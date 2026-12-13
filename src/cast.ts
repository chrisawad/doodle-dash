import { publicGame } from './game.ts'
import type { Request, Stroke } from './protocol.ts'

// Static hosts can use a registered Web Receiver. Otherwise the Node server
// supplies HLS to Google's built-in Default Media Receiver.
const appId = import.meta.env.VITE_CAST_APP_ID?.trim()
export const customReceiver = Boolean(appId)
const namespace = 'urn:x-cast:com.doodledash.display'
type DisplayMessage = Extract<Request, { type: 'publish' | 'ink' }> & { qr?: string }
type CastSession = {
  loadMedia(request: unknown): Promise<void>
  sendMessage(namespace: string, data: object): Promise<void>
}
type MediaInfo = {
  streamType: string
  metadata: { title: string }
  hlsSegmentFormat?: string
  hlsVideoSegmentFormat?: string
}
type CastContext = {
  setOptions(options: Record<string, unknown>): void
  requestSession(): Promise<void>
  getCurrentSession(): CastSession | null
  endCurrentSession(stop: boolean): void
  addEventListener(event: string, listener: (event: { sessionState: string }) => void): void
}
type Sender = {
  __onGCastApiAvailable?: (available: boolean) => void
  cast: {
    framework: {
      CastContext: { getInstance(): CastContext }
      CastContextEventType: { SESSION_STATE_CHANGED: string }
    }
  }
  chrome: {
    cast: {
      AutoJoinPolicy: { ORIGIN_SCOPED: string; TAB_AND_ORIGIN_SCOPED: string }
      media: {
        DEFAULT_MEDIA_RECEIVER_APP_ID: string
        StreamType: { LIVE: string }
        MediaInfo: new (url: string, type: string) => MediaInfo
        GenericMediaMetadata: new () => { title: string }
        LoadRequest: new (info: MediaInfo) => unknown
        HlsSegmentFormat?: { TS: string }
        HlsVideoSegmentFormat?: { MPEG2_TS: string }
      }
    }
  }
}
const sender = window as unknown as Sender
let context: CastContext | undefined
let loading: Promise<boolean> | undefined
let connected = false
let display: CastSession | null = null
class SendQueue {
  pending = Promise.resolve()
  extension?: number[]
  correction?: number
  revision = 0
}
let queue = new SendQueue()
const changes = new Set<() => void>()
function update(value: boolean) {
  clearTimeout(queue.correction)
  queue = new SendQueue()
  if (!value) display = null
  connected = value
  changes.forEach((cb) => cb())
}
export function castActive() {
  return connected
}
export function onCast(cb: () => void) {
  changes.add(cb)
  return () => {
    changes.delete(cb)
  }
}

// Sound effects are short-lived. Never queue them behind a board snapshot,
// cancel an ink correction or stop a working display if an effect is lost.
export async function sendCastSound(notes: number[], duration: number) {
  if (!display) return
  try {
    await display.sendMessage(namespace, { type: 'sound', notes, duration })
  } catch {
    // The next cue can still play.
  }
}

export function sendDisplay(message: DisplayMessage, strokes?: Stroke[]): void {
  const session = display
  if (!session) return
  const stream = queue
  clearTimeout(stream.correction)
  stream.correction = undefined
  const revision = ++stream.revision
  if (message.type === 'ink' && strokes) {
    // Board updates are immutable. Keep only the most recent snapshot, so
    // a missed stroke start can recover without resending game or QR data.
    stream.correction = window.setTimeout(() => {
      if (stream !== queue || stream.revision !== revision) return
      stream.correction = undefined
      enqueue(session, { type: 'board', strokes }, revision)
    }, 400)
  }
  const safe =
    message.type === 'publish' && message.game
      ? { ...message, game: publicGame(message.game, 'tv') }
      : message
  enqueue(session, safe)
}

// Keep each Cast message below its 64 KiB limit, including the envelope and
// JSON escaping. Send large snapshots in order before later incremental ink.
function enqueue(
  session: CastSession,
  message: DisplayMessage | { type: 'board'; strokes: Stroke[] },
  revision?: number,
) {
  const stream = queue
  const current = () => stream === queue && (revision === undefined || stream.revision === revision)
  // Only the unsent tail may be extended. Never mutate the phone's points.
  let points: number[] | undefined
  if (message.type === 'ink' && message.ink.type === 'extend') {
    if (stream.extension) {
      for (const value of message.ink.points) stream.extension.push(value)
      return
    }
    points = message.ink.points.slice()
    message = { type: 'ink', ink: { type: 'extend', points } }
  }
  stream.extension = points
  const size = 12_000
  stream.pending = stream.pending
    .then(async () => {
      if (!current()) return
      if (stream.extension === points) stream.extension = undefined
      const json = JSON.stringify(message)
      if (json.length <= size) return session.sendMessage(namespace, message)
      for (let i = 0; i < json.length && current(); i += size) {
        await session.sendMessage(namespace, {
          type: 'part',
          start: i === 0,
          end: i + size >= json.length,
          data: json.slice(i, i + size),
        })
      }
    })
    .catch(() => {
      if (current()) stopCast()
    })
}

export function loadCast() {
  if (loading) return loading
  if (!window.isSecureContext || !('PresentationRequest' in window)) return Promise.resolve(false)
  loading = new Promise<boolean>((resolve) => {
    const timeout = setTimeout(() => resolve(false), 8000)
    sender.__onGCastApiAvailable = (available) => {
      clearTimeout(timeout)
      if (!available || !sender.cast?.framework) return resolve(false)
      const { framework } = sender.cast
      const { media, AutoJoinPolicy } = sender.chrome.cast
      context = framework.CastContext.getInstance()
      context.setOptions({
        receiverApplicationId: appId || media.DEFAULT_MEDIA_RECEIVER_APP_ID,
        // A second game tab must not automatically publish to the first tab's TV.
        autoJoinPolicy: customReceiver ? AutoJoinPolicy.TAB_AND_ORIGIN_SCOPED : AutoJoinPolicy.ORIGIN_SCOPED,
      })
      context.addEventListener(framework.CastContextEventType.SESSION_STATE_CHANGED, (e) => {
        if (e.sessionState === 'SESSION_ENDED') update(false)
        if (customReceiver && e.sessionState === 'SESSION_RESUMED') {
          display = context?.getCurrentSession() ?? null
          update(Boolean(display))
        }
      })
      resolve(true)
    }
    const script = document.createElement('script')
    script.async = true
    script.referrerPolicy = 'no-referrer'
    script.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1'
    script.onerror = () => resolve(false)
    document.head.append(script)
  })
  return loading
}
export async function castScreen(code: string) {
  if (!context) throw new Error('Use Chrome on Android or desktop to cast.')
  try {
    await context.requestSession()
  } catch {
    throw new Error('No TV selected. Check that your device and TV are on the same Wi-Fi.')
  }
  const session = context.getCurrentSession()
  if (!session) throw new Error('Choose a Chromecast device and try again.')
  if (customReceiver) {
    try {
      await session.sendMessage(namespace, { type: 'hello' })
    } catch (cause) {
      context.endCurrentSession(true)
      throw new Error('The TV couldn’t open Doodle Dash. Try the browser TV view instead.', { cause })
    }
    display = session
    update(true)
    return
  }
  try {
    const response = await fetch('/cast/' + encodeURIComponent(code), { method: 'POST' })
    if (!response.ok) throw new Error()
    const { url } = await response.json()
    const { media } = sender.chrome.cast
    const info = new media.MediaInfo(new URL(url, location.origin).href, 'application/x-mpegURL')
    info.streamType = media.StreamType.LIVE
    info.metadata = new media.GenericMediaMetadata()
    info.metadata.title = 'Doodle Dash'
    if (media.HlsSegmentFormat) info.hlsSegmentFormat = media.HlsSegmentFormat.TS
    if (media.HlsVideoSegmentFormat) info.hlsVideoSegmentFormat = media.HlsVideoSegmentFormat.MPEG2_TS
    await session.loadMedia(new media.LoadRequest(info))
    update(true)
  } catch {
    context.endCurrentSession(true)
    throw new Error('The TV couldn’t load the stream. Open the TV view in Chrome and cast that tab instead.')
  }
}
export function stopCast() {
  if (connected) context?.endCurrentSession(true)
  update(false)
}
