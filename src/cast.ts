import { publicGame } from './game.ts'
import type { Request } from './protocol.ts'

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
let pending = Promise.resolve()
const changes = new Set<() => void>()
function update(value: boolean) {
  if (!value) {
    display = null
    pending = Promise.resolve()
  }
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

// Keep each Cast message below its 64 KiB limit, including the envelope and
// JSON escaping. Send large snapshots in order before later incremental ink.
export function sendDisplay(message: DisplayMessage): void {
  const session = display
  if (!session) return
  const safe =
    message.type === 'publish' && message.game
      ? { ...message, game: publicGame(message.game, 'tv') }
      : message
  const json = JSON.stringify(safe)
  const size = 12_000
  pending = pending
    .then(async () => {
      if (display !== session) return
      if (json.length <= size) return session.sendMessage(namespace, safe)
      for (let i = 0; i < json.length && display === session; i += size) {
        await session.sendMessage(namespace, {
          type: 'part',
          start: i === 0,
          end: i + size >= json.length,
          data: json.slice(i, i + size),
        })
      }
    })
    .catch(() => {
      if (display === session) stopCast()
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
