import { publicGame } from './game.ts'
import type { Request, Stroke } from './protocol.ts'

// Static hosts can use a registered Web Receiver. Otherwise the Node server
// supplies HLS to Google's built-in Default Media Receiver.
const appId = import.meta.env.VITE_CAST_APP_ID?.trim()
export const customReceiver = Boolean(appId)
const namespace = 'urn:x-cast:com.doodledash.display'
type DisplayMessage = Extract<Request, { type: 'publish' | 'ink' }> & { qr?: string; music?: boolean }
type Reply = (namespace: string, data: string | { type?: string; requestId?: number }) => void
type CastSession = {
  getSessionId(): string
  addMessageListener(namespace: string, listener: Reply): void
  removeMessageListener(namespace: string, listener: Reply): void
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
      requestSessionById?(sessionId: string): void
      AutoJoinPolicy: { ORIGIN_SCOPED: string; TAB_AND_ORIGIN_SCOPED: string; PAGE_SCOPED: string }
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
let resumeId: string | undefined
let attempt = 0
class SendQueue {
  pending = Promise.resolve()
  extension?: number[]
  correction?: number
  revision = 0
}
let queue = new SendQueue()
const changes = new Set<() => void>()
function resetQueue() {
  clearTimeout(queue.correction)
  queue = new SendQueue()
}
function update(value: boolean) {
  attempt++
  resetQueue()
  if (!value) display = null
  resumeId = undefined
  connected = value
  changes.forEach((cb) => cb())
}
export function castActive() {
  return connected
}
export function castSessionId() {
  return display?.getSessionId()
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

// Keep preferences ordered with snapshots. The receiver runs its own loop.
export function sendCastMusic(enabled: boolean) {
  if (display) enqueue(display, { type: 'music', enabled })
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
  message: DisplayMessage | { type: 'board'; strokes: Stroke[] } | { type: 'music'; enabled: boolean },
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
      // Mobile browsers can reject sends while freezing the page. The wake
      // check will replace the board, so don't end a working TV session here.
      if (current() && !document.hidden) stopCast()
    })
}

// A mobile browser can retain a session object even after losing its receiver.
// Probe outside the drawing queue, which may itself be waiting on a frozen send.
function checkReceiver(session: CastSession, requestId: number) {
  return new Promise<boolean>((resolve) => {
    const timeout = window.setTimeout(() => done(false), 5000)
    const reply: Reply = (name, message) => {
      if (name !== namespace) return
      try {
        const data = typeof message === 'string' ? JSON.parse(message) : message
        if (data?.type === 'displayStatus' && data.requestId === requestId) done(true)
      } catch {
        // Ignore unrelated messages.
      }
    }
    function done(ok: boolean) {
      clearTimeout(timeout)
      resolve(ok)
      try {
        session.removeMessageListener(namespace, reply)
      } catch {
        // The session may already have ended.
      }
    }
    try {
      session.addMessageListener(namespace, reply)
      void session.sendMessage(namespace, { type: 'hello' })
        .then(() => {
          if (requestId === attempt) return session.sendMessage(namespace, { type: 'getDisplayStatus', requestId })
        })
        .catch(() => done(false))
    } catch {
      done(false)
    }
  })
}

export async function resumeCast(savedId?: string) {
  if (!customReceiver) return
  if (savedId) resumeId = savedId
  const expected = castSessionId() || resumeId
  if (!display && !expected) return
  // A delayed failure from before sleep must not end the session during the probe.
  resetQueue()
  const ticket = ++attempt
  if (!context && !(await loadCast())) return
  if (ticket !== attempt || !context) return
  let session: CastSession | null
  try {
    session = context.getCurrentSession()
  } catch {
    return update(false)
  }
  if (!session) {
    // Release the chooser immediately. Chrome can still rediscover the exact
    // same session asynchronously after a cold start or a network change.
    if (display) update(false)
    if (expected) {
      resumeId = expected
      try {
        sender.chrome.cast.requestSessionById?.(expected)
      } catch {
        // Continue with manual selection.
      }
    }
    return
  }
  if (expected && session.getSessionId() !== expected) return update(false)
  const alive = await checkReceiver(session, ticket)
  if (ticket !== attempt || document.hidden) return
  if (!alive) return endSession()
  display = session
  // Reset stale sends and publish a fresh, TV-safe game and board snapshot.
  update(true)
}

export function loadCast(fresh = false) {
  if (context) return Promise.resolve(true)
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
      context.addEventListener(framework.CastContextEventType.SESSION_STATE_CHANGED, (e) => {
        if (e.sessionState === 'SESSION_ENDED' && (connected || resumeId)) update(false)
        if (e.sessionState === 'SESSION_RESUMED' || (resumeId && e.sessionState === 'SESSION_STARTED'))
          void resumeCast()
      })
      context.setOptions({
        receiverApplicationId: appId || media.DEFAULT_MEDIA_RECEIVER_APP_ID,
        // A second game tab must not automatically publish to the first tab's TV.
        autoJoinPolicy: fresh ? AutoJoinPolicy.PAGE_SCOPED
          : customReceiver ? AutoJoinPolicy.TAB_AND_ORIGIN_SCOPED : AutoJoinPolicy.ORIGIN_SCOPED,
        ...(fresh && { resumeSavedSession: false }),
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
  void loading.then((available) => {
    if (!available) loading = undefined
  })
  return loading
}
// Chrome can reject the picker before showing it. Framework versions return
// either the error code itself or an object. Never show raw SDK data.
function pickerMessage(error: unknown) {
  const code = typeof error === 'string' ? error : (error as { code?: string })?.code
  switch (String(code).toLowerCase()) {
    case 'cancel':
      return 'No TV selected. If the list didn’t open, reset Cast.'
    case 'receiver_unavailable':
      return 'No compatible TV found. Check that the TV is on and using the same Wi-Fi.'
    case 'invalid_parameter':
      return 'The TV picker may already be open. If you can’t see it, reset Cast.'
    case 'timeout':
      return 'The TV took too long to respond. Try again or reset Cast.'
    case 'session_error':
    case 'channel_error':
      return 'The TV connection was lost. Reset Cast to reconnect.'
    default:
      return 'Couldn’t open the TV list. Try again or reset Cast.'
  }
}

export async function castScreen(code: string, signal?: AbortSignal) {
  if (!context) throw new Error('Use Chrome on Android or desktop to cast.')
  resumeId = undefined
  const ticket = ++attempt
  try {
    await context.requestSession()
  } catch (error) {
    throw new Error(pickerMessage(error))
  }
  if (signal?.aborted || ticket !== attempt) return
  const session = context.getCurrentSession()
  if (!session) throw new Error('No TV connected. Try again or reset Cast.')
  if (customReceiver) {
    const alive = await checkReceiver(session, ticket)
    if (ticket !== attempt || signal?.aborted) return
    if (!alive) {
      endSession()
      throw new Error('The TV didn’t respond. Choose your TV again or use the browser TV view.')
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
    if (!signal?.aborted && ticket === attempt) update(true)
  } catch {
    if (ticket === attempt) endSession()
    throw new Error('The TV couldn’t load the stream. Open the TV view in Chrome and cast that tab instead.')
  }
}
function endSession(stop = true) {
  update(false)
  try {
    context?.endCurrentSession(stop)
  } catch {
    // Even a stale SDK session must not trap the user on Stop casting.
  }
}
// The SDK may still own a stale route even though the game has no display.
// Detach this sender without stopping another device's session.
export function detachCast() {
  endSession(false)
}
export function stopCast() {
  if (connected) endSession()
  else update(false)
}
