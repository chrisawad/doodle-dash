import { useSyncExternalStore } from 'react'
import { castActive, castSessionId, customReceiver, detachCast, onCast, resumeCast, sendDisplay, stopCast } from './cast.ts'
import { musicOn, routeGameAudio, setMusicScene, soundOn } from './sound.ts'
import type { SetupDraft } from './Setup.tsx'
import { addInk } from './Board.tsx'
import { hasReplay, replaySpeed, type ReplaySpeed } from './replay.ts'
import {
  createRematch,
  applyAction,
  publicGame,
  MAX_PLAYERS,
  type Action,
  type Game,
  type GameSettings,
} from './game.ts'
import type { Ink, Join, Request, Response, Role, Stroke } from './protocol.ts'
import { checkpoint, forget, read, recover, refreshBackup, remember, rememberCast, savedInTab, waitingPublicSearch } from './recovery.ts'

type Status = 'idle' | 'connecting' | 'connected' | 'reconnecting'
type Rejoin = {
  code: string
  publicLobby: boolean
  attempt: number
  reason?: string
  phase: 'relay' | 'paused' | 'offline' | 'waiting' | 'trying' | 'manual' | 'syncing' | 'matching'
  canReload: boolean
}
type Session = {
  game: Game | null
  replaySpeed: ReplaySpeed
  strokes: Stroke[]
  seat: Role | null
  code: string
  isPublic: boolean
  newInvite: boolean
  status: Status
  rejoin?: Rejoin
  relayStatus?: 'pending' | 'failed'
  players: boolean[]
  invite: string
  error: string
  miss: string
  tvCode: string
  tvStatus: Status
  viewers: number
}
const initial: Omit<Session, 'replaySpeed'> = {
  game: null,
  strokes: [],
  seat: null,
  code: '',
  isPublic: false,
  newInvite: false,
  status: 'idle',
  rejoin: undefined,
  relayStatus: undefined,
  players: [false, false],
  invite: '',
  error: '',
  miss: '',
  tvCode: '',
  tvStatus: 'idle',
  viewers: 0,
}
function savedReplaySpeed() {
  try {
    return replaySpeed(Number(localStorage.getItem('dd-replay-speed')))
  } catch {
    return replaySpeed()
  }
}
let current: Session = { ...initial, replaySpeed: savedReplaySpeed() }
const listeners = new Set<() => void>()
function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}
export function useSession() {
  return useSyncExternalStore(subscribe, () => current)
}

function set(update: Partial<Session>) {
  current = { ...current, ...update }
  if ('game' in update || 'seat' in update) {
    const { game, seat, isPublic } = current
    setMusicScene(!!game && game.phase !== 'finished' && seat !== 'tv', !isPublic && typeof seat === 'number' && seat > 0)
  }
  for (const cb of listeners) cb()
}

export function changeReplaySpeed(speed: ReplaySpeed) {
  set({ replaySpeed: speed })
  try {
    localStorage.setItem('dd-replay-speed', String(speed))
  } catch {
    // The choice still applies until the tab closes.
  }
  if (hasReplay(current.game, current.strokes)) publish()
}

function publish() {
  const { game, strokes } = current
  const full = game && game.names.length + (game.queue?.length ?? 0) >= MAX_PLAYERS
  const invite = !full && typeof current.seat === 'number' && !current.rejoin?.publicLobby ? current.code : undefined
  const display = game && publicGame(game, 'tv')
  if (display) display.replaySpeed = current.replaySpeed
  mirror.send({ type: 'publish', game: display, strokes, now: Date.now(), invite })
}

let castInvite: { code: string; png: string } | undefined
export function setCastInvite(code: string, png: string) {
  castInvite = png ? { code, png } : undefined
  if (png && castActive()) publish()
}

class Connection {
  socket?: WebSocket
  peer?: ReturnType<typeof import('./peer.ts').openPeer>
  generation = 0
  retry?: number
  failures = 0
  attempts = 0
  handshake?: Join
  private publicSearch?: Extract<Join, { type: 'joinPublic' }>
  shared: boolean
  key: string
  constructor(shared = false) {
    this.shared = shared
    this.key = shared ? 'dd-screen' : 'dd-seat'
  }
  reconnecting(phase: Rejoin['phase'], reason?: string) {
    if (this.shared) return set({ tvStatus: 'reconnecting' })
    const seat = this.handshake
    if (!seat || !('code' in seat) || !seat.code) return
    const publicLobby = !!this.publicSearch || (current.isPublic && current.seat === 0 && !current.game)
    const hideOldInvite = publicLobby && current.status === 'connected'
    set({
      status: 'reconnecting',
      rejoin: {
        phase,
        publicLobby,
        reason,
        code: seat.code,
        attempt: this.attempts,
        canReload: seat.type === 'resume' && seat.token.startsWith('guest-') && savedInTab(this.key),
      },
    })
    if (hideOldInvite) publish()
  }
  send(message: Request) {
    if (this.shared && message.type === 'ink') sendDisplay(message, current.strokes)
    if (this.shared && message.type === 'publish') {
      const qr = castInvite && castInvite.code === message.invite ? castInvite.png : undefined
      sendDisplay({ ...message, qr, music: soundOn() && musicOn() })
    }
    if (this.peer) return this.peer.send(message)
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message))
  }
  // Dropping a stale transport must never send a player-initiated leave.
  detach() {
    clearTimeout(this.retry)
    this.generation++
    this.peer?.close()
    this.peer = undefined
    this.socket?.close()
    this.socket = undefined
  }
  close() {
    this.send({ type: 'leave' })
    this.detach()
    if (this.handshake?.type === 'resume' && this.handshake.token.startsWith('host-')) {
      remember('doodle-dash-v1-' + this.handshake.code, null)
    }
    this.failures = 0
    this.attempts = 0
    this.publicSearch = undefined
    this.handshake = undefined
    remember(this.key, null)
  }
  resume(manual = false) {
    if (this.handshake?.type !== 'resume' && !(this.handshake?.type === 'watch' && current.code)) return
    if (!manual && !this.shared && current.rejoin?.phase === 'paused') return
    this.detach()
    if (manual) this.failures = 0
    this.open(this.handshake, true, manual)
  }
  wake() {
    const status = this.shared ? current.tvStatus : current.status
    if (status === 'reconnecting') {
      // Visibility and online events can arrive together before the peer loads.
      if (!this.shared && current.rejoin?.phase !== 'offline' && current.rejoin?.phase !== 'waiting') return
      if (!this.peer && !this.socket) this.resume()
    } else if (status === 'connected' && !this.peer?.refresh()) this.resume()
  }
  open(handshake: Join, retry = false, manual = false) {
    this.handshake = handshake
    const search = this.publicSearch
    let welcomed = false
    if (retry) {
      // Android's offline hint can outlast the actual outage. A user retry
      // must still make a real connection attempt with the saved seat.
      if (!manual && !navigator.onLine) return this.reconnecting('offline')
      this.attempts++
      this.reconnecting(search ? 'matching' : manual ? 'manual' : 'trying')
    } else set(this.shared ? { tvStatus: 'connecting' } : { status: 'connecting', rejoin: undefined, relayStatus: undefined })
    const version = ++this.generation
    const receive = (data: Response, pendingInk?: Ink[]) => {
      if (version !== this.generation) return
      switch (data.type) {
        case 'welcome': {
          welcomed = true
          clearTimeout(this.retry)
          this.failures = 0
          this.publicSearch = undefined
          const moved = search && handshake.type === 'resume' && data.code !== handshake.code
          if (moved) remember('doodle-dash-v1-' + handshake.code, null)
          this.handshake =
            data.role === 'tv'
              ? { type: 'watch', code: data.code }
              : { type: 'resume', code: data.code, token: data.token }
          if (data.role !== 'tv') remember(this.key, this.handshake)
          if (this.shared) {
            set({ tvStatus: 'connected', tvCode: data.code, error: '' })
            if (tvAudio) this.send({ type: 'castAudio', active: true })
            publish()
          } else {
            if (this.handshake.type === 'resume' && !data.token.startsWith('host-')) {
              checkpoint({ seat: this.handshake })
            }
            // A guest's seat can be confirmed before the board arrives.
            // Keep the reconnect screen until we actually have the turn.
            const pending = retry && !!this.peer && data.role !== 0
            if (pending) this.reconnecting('syncing')
            set({
              seat: data.role,
              code: data.code,
              isPublic: !!data.public,
              newInvite: !!moved && data.role === 0,
              rejoin: pending ? current.rejoin : undefined,
              relayStatus: undefined,
              status: pending ? 'reconnecting' : 'connected',
              error: '',
            })
            if (typeof data.role === 'number' && !data.public && customReceiver && castActive())
              this.send({ type: 'castAudio', active: true })
            if (typeof data.role === 'number' && location.search)
              history.replaceState({}, '', location.pathname)
            if (data.role === 'tv') history.replaceState({}, '', location.pathname + '?tv=' + data.code)
          }
          break
        }
        case 'state':
          if (!this.shared) {
            this.attempts = 0
            // Apply the route before React plays the phase cue on join or resume.
            updateAudio(data.castAudio)
            const game = data.game
            if (game?.deadline) game.deadline += Date.now() - data.now
            const seat = typeof current.seat === 'number' ? (data.seat ?? current.seat) : current.seat
            set({
              game,
              seat,
              status: 'connected',
              rejoin: undefined,
              strokes: pendingInk && game?.phase === 'drawing' && game.turn % game.names.length === seat
                ? pendingInk.reduce(addInk, data.strokes)
                : data.strokes,
              invite: seat === 'tv' ? data.invite || '' : '',
              miss: '',
              error: '',
            })
            if (typeof current.seat === 'number') refreshBackup()
            publish()
          }
          break
        case 'presence':
          if (this.shared) set({ viewers: data.viewers })
          else {
            updateAudio(data.castAudio)
            set({ players: data.players })
          }
          break
        case 'ink':
          set({ strokes: addInk(current.strokes, data.ink) })
          mirror.send(data)
          break
        case 'miss':
          set({ miss: data.text })
          break
        case 'error':
          if (data.fatal) {
            if (search && !welcomed) return lost(data.message)
            // Losing a seated player's room ends its TV session too. A failed
            // mirror or initial join should only reset that connection.
            if (!this.shared && this.handshake?.type === 'resume') leave()
            else this.reset()
          }
          set({ error: data.message })
      }
    }
    const lost = (pause?: string) => {
      if (version !== this.generation) return
      this.detach()
      if (this.handshake?.type === 'resume' || (this.handshake?.type === 'watch' && current.code)) {
        // Only fall back after the original room failed to reopen. Keep its
        // credentials until matchmaking actually assigns us another seat.
        if (import.meta.env.VITE_STATIC === 'true' && retry && !welcomed && !search && !this.shared && !current.game) {
          this.publicSearch = waitingPublicSearch(handshake)
        }
        if (pause) return this.reconnecting('paused', pause)
        this.reconnecting(navigator.onLine ? 'waiting' : 'offline')
        if (!navigator.onLine || (document.hidden && this.handshake?.type === 'resume')) return
        this.retry = window.setTimeout(
          () => {
            if (!this.handshake || (document.hidden && this.handshake.type === 'resume')) return
            this.open(this.handshake, true)
          },
          Math.min(4000, 750 * 2 ** Math.min(this.failures++, 3)),
        )
      } else {
        this.reset()
        set({
          error: pause || 'Couldn’t connect. Check your connection and try again.',
          relayStatus: pause ? 'failed' : undefined,
        })
      }
    }
    if (import.meta.env.VITE_STATIC === 'true') {
      void import('./peer.ts')
        .then(({ openPeer }) => {
          if (version !== this.generation) return
          // A TV has no seat token. Its rejoin looks like a first visit to
          // the transport, which ends a silent watch after 20 seconds. The
          // first offer can reach the retiring host. Retry it once on the
          // same 9-second deadline as a returning player, using the same code.
          if (retry && handshake.type === 'watch' && this.attempts === 1) {
            this.retry = window.setTimeout(() => lost(), 9_000)
          }
          this.peer = openPeer(search ?? handshake, receive, lost, () => {
            if (version !== this.generation) return
            clearTimeout(this.retry) // The relay verification has its own deadline.
            if (retry) this.reconnecting('relay')
            else set({ relayStatus: 'pending' })
          })
        })
        .catch(() => {
          if (handshake.type === 'resume') return lost()
          receive({
            type: 'error',
            message: 'Couldn’t start direct play. Check your connection and reload.',
            fatal: true,
          })
        })
      return
    }
    const url = new URL('/play', location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const socket = new WebSocket(url)
    this.socket = socket
    const timer = window.setTimeout(() => socket.close(), 9000)
    socket.onopen = () => {
      if (this.socket === socket) this.send(handshake)
    }
    socket.onmessage = (event) => {
      clearTimeout(timer)
      receive(JSON.parse(event.data) as Response)
    }
    socket.onclose = () => {
      clearTimeout(timer)
      lost()
    }
  }
  reset() {
    this.close()
    if (this.shared) set({ tvStatus: 'idle', tvCode: '', viewers: 0 })
    else {
      updateAudio(false)
      set({
        status: 'idle',
        relayStatus: undefined,
        rejoin: undefined,
        seat: null,
        code: '',
        isPublic: false,
        newInvite: false,
        game: null,
        strokes: [],
        players: [false, false],
        invite: '',
        miss: '',
      })
      publish()
    }
  }
}
const room = new Connection()
const mirror = new Connection(true)
let roomCasting = false
let tvAudio = false
function updateAudio(active: boolean | undefined) {
  roomCasting = !current.isPublic && active === true
  const next = (customReceiver && castActive()) || roomCasting
  if (next === tvAudio) return
  tvAudio = next
  routeGameAudio(next)
  if (current.tvStatus === 'connected') mirror.send({ type: 'castAudio', active: next })
}
onCast(() => {
  rememberCast(castSessionId())
  if (customReceiver && typeof current.seat === 'number' && !current.isPublic && current.status === 'connected')
    room.send({ type: 'castAudio', active: castActive() })
  updateAudio(roomCasting)
  if (castActive()) publish()
})

export function connect(request: Join) {
  clearError()
  if (!navigator.onLine) {
    set({ error: 'Connect to the internet to use another screen.' })
    return
  }
  if (request.type === 'mirror') {
    // A reset reopens the dialog before recovery necessarily owns the tab.
    // Let restore() reclaim the original browser TV code after taking the lock.
    if (castRestart && !location.search && read('dd-screen')) return
    if (!mirror.handshake) mirror.open(request)
  } else if (!room.handshake) room.open(request)
}
export function stopMirror() {
  mirror.reset()
}
export function clearError() {
  set({ error: '', relayStatus: undefined })
}
export function leave() {
  // Detaching Cast can immediately route sound back to the phone.
  setMusicScene(false, false)
  stopCast()
  room.reset()
  stopMirror()
  remember('dd-local', null)
  forget()
  set(initial)
  if (location.search) history.replaceState({}, '', location.pathname)
}
export function start(game: Game) {
  set({ game, strokes: [], miss: '', error: '' })
  saveLocal(game, [])
  publish()
}
export function replay(settings?: GameSettings) {
  const { game, seat } = current
  if (seat === 0) room.send({ type: 'replay', settings })
  else if (seat === null && game) {
    const next = createRematch(game, settings)
    if (next) start(next)
  }
}
export function act(action: Action) {
  const { game, seat } = current
  if (!game) return
  if (seat !== null) {
    room.send({ type: 'action', action })
    return
  }
  const next = structuredClone(game)
  if (applyAction(next, action)) {
    const strokes = action.type === 'pick' && next.phase === 'drawing' ? [] : current.strokes
    set({ game: next, strokes, miss: '', error: '' })
    saveLocal(next, strokes)
    publish()
  }
}
export function draw(ink: Ink) {
  if (current.game?.phase !== 'drawing') return
  set({ strokes: addInk(current.strokes, ink) })
  room.send({ type: 'ink', ink })
  mirror.send({ type: 'ink', ink })
  if (current.seat === null) drawingSave ??= window.setTimeout(persistDrawing, 500)
}

let drawingSave: number | undefined
function saveLocal(game: Game, strokes: Stroke[]) {
  const local = { game, strokes }
  remember('dd-local', local)
  checkpoint({ local })
}
function persistDrawing() {
  clearTimeout(drawingSave)
  drawingSave = undefined
  const { game, strokes, seat } = current
  if (game?.phase === 'drawing' && seat === null) saveLocal(game, strokes)
}
export function retryRoom() {
  const phase = current.rejoin?.phase
  if (phase === 'offline' || phase === 'waiting' || phase === 'trying' || phase === 'paused') room.resume(true)
}

export function reloadRoom() {
  // Reopen a guest's original seat. Never send leave or rejoin by name.
  if (current.status !== 'reconnecting' || !current.rejoin?.canReload) return
  const seat = room.handshake
  if (seat?.type !== 'resume') return
  remember('dd-seat', seat)
  if (!savedInTab('dd-seat')) return retryRoom()
  refreshBackup()
  location.reload()
}

const resetKey = 'dd-reset-cast'
export const castRestart = read<{ draft?: SetupDraft }>(resetKey)
if (castRestart) remember(resetKey, null)

// A hung native picker belongs to the page's CastContext. A new document
// gives the user a clean picker, without sending a leave or losing the game.
export function resetCast(draft?: SetupDraft) {
  if (!navigator.onLine) return 'Reconnect to the internet before resetting Cast.'
  if (current.status === 'reconnecting' || current.status === 'connecting')
    return 'Wait for your game to reconnect before resetting Cast.'
  persistDrawing()
  room.peer?.save()
  mirror.peer?.save()
  refreshBackup()
  const seat = room.handshake
  const needs = current.game && current.seat === null ? ['dd-local'] : []
  if (seat?.type === 'resume') {
    needs.push('dd-seat')
    if (seat.token.startsWith('host-')) needs.push('doodle-dash-v1-' + seat.code)
  }
  remember(resetKey, { draft })
  if (!savedInTab(resetKey) || !needs.every(savedInTab)) {
    remember(resetKey, null)
    return 'Can’t safely reload your game. Keep playing or use the browser TV view.'
  }
  detachCast()
  location.reload()
  return ''
}

export function restore(query: URLSearchParams) {
  function suspend() {
    persistDrawing()
    refreshBackup()
  }
  function wake() {
    if (document.hidden) return
    void resumeCast()
    if (current.game?.phase === 'drawing' && current.seat === null) act({ type: 'timeout' })
    room.wake()
    mirror.wake()
  }
  window.addEventListener('pagehide', suspend)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) wake()
  })
  window.addEventListener('offline', () => {
    suspend()
    room.resume()
    mirror.resume()
  })
  window.addEventListener('online', wake)
  document.addEventListener('visibilitychange', () => (document.hidden ? suspend() : wake()))
  if (query.has('tv')) {
    const code = query.get('tv')
    if (code) connect({ type: 'watch', code })
    return
  }
  const invite = query.get('join')?.toUpperCase() ?? null
  const screen = read<Join>('dd-screen')
  const restoring = recover(invite, ({ seat, local, castId }) => {
    if (castId && !castRestart) void resumeCast(castId)
    if (seat) {
      remember('dd-seat', seat)
      room.open(seat, true)
    } else if (local) {
      set({ game: local.game, strokes: local.strokes })
      saveLocal(local.game, local.strokes)
      if (local.game.phase === 'drawing') act({ type: 'timeout' })
    }
    if (screen && invite === null) mirror.open(screen, true)
  })
  if (!restoring && screen && invite === null) mirror.open(screen, true)
}
