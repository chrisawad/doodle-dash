import { useSyncExternalStore } from 'react'
import { castActive, onCast, sendDisplay, stopCast } from './cast.ts'
import { addInk } from './Board.tsx'
import { createGame, applyAction, publicGame, type Action, type Difficulty, type Game } from './game.ts'
import type { Ink, Join, Request, Response, Role, Stroke } from './protocol.ts'

type Status = 'idle' | 'connecting' | 'connected' | 'reconnecting'
type Session = {
  game: Game | null
  strokes: Stroke[]
  seat: Role | null
  code: string
  status: Status
  players: [boolean, boolean]
  error: string
  miss: string
  tvCode: string
  tvStatus: Status
  viewers: number
}
const initial: Session = {
  game: null,
  strokes: [],
  seat: null,
  code: '',
  status: 'idle',
  players: [false, false],
  error: '',
  miss: '',
  tvCode: '',
  tvStatus: 'idle',
  viewers: 0,
}
let current = initial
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

function remember(key: string, value: unknown) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value))
    else sessionStorage.removeItem(key)
  } catch {
    /* Storage can be disabled. Play still works in memory. */
  }
}
function read(key: string) {
  try {
    return JSON.parse(sessionStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}
function set(update: Partial<Session>) {
  current = { ...current, ...update }
  for (const cb of listeners) cb()
}

function publish() {
  const { game, strokes } = current
  mirror.send({ type: 'publish', game: game && publicGame(game, 'tv'), strokes, now: Date.now() })
}

class Connection {
  socket?: WebSocket
  peer?: ReturnType<typeof import('./peer.ts').openPeer>
  generation = 0
  retry?: number
  handshake?: Join
  shared: boolean
  key: string
  constructor(shared = false) {
    this.shared = shared
    this.key = shared ? 'dd-screen' : 'dd-seat'
  }
  status(value: Status) {
    set(this.shared ? { tvStatus: value } : { status: value })
  }
  send(message: Request) {
    if (this.shared && (message.type === 'publish' || message.type === 'ink')) sendDisplay(message)
    if (this.peer) return this.peer.send(message)
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message))
  }
  close() {
    clearTimeout(this.retry)
    this.send({ type: 'leave' })
    this.generation++
    this.peer?.close()
    this.peer = undefined
    this.socket?.close()
    this.socket = undefined
    this.handshake = undefined
    remember(this.key, null)
  }
  open(handshake: Join, retry = false) {
    this.handshake = handshake
    this.status(retry ? 'reconnecting' : 'connecting')
    const version = ++this.generation
    const receive = (data: Response) => {
      if (version !== this.generation) return
      switch (data.type) {
        case 'welcome': {
          this.handshake =
            data.role === 'tv'
              ? { type: 'watch', code: data.code }
              : { type: 'resume', code: data.code, token: data.token }
          if (data.role !== 'tv') remember(this.key, this.handshake)
          if (this.shared) {
            set({ tvStatus: 'connected', tvCode: data.code, error: '' })
            publish()
          } else {
            set({ seat: data.role, code: data.code, status: 'connected', error: '' })
            if (data.role === 1 && location.search) history.replaceState({}, '', location.pathname)
            if (data.role === 'tv') history.replaceState({}, '', location.pathname + '?tv=' + data.code)
          }
          break
        }
        case 'state':
          if (!this.shared) {
            const game = data.game
            if (game?.deadline) game.deadline += Date.now() - data.now
            set({ game, strokes: data.strokes, miss: '', error: '' })
            publish()
          }
          break
        case 'presence':
          if (this.shared) set({ viewers: data.viewers })
          else set({ players: data.players })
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
            // Losing a seated player's room ends its TV session too. A failed
            // mirror or initial join should only reset that connection.
            if (!this.shared && this.handshake?.type === 'resume') leave()
            else this.reset()
          }
          set({ error: data.message })
      }
    }
    const lost = () => {
      if (version !== this.generation) return
      this.generation++
      this.peer?.close()
      this.peer = undefined
      if (this.handshake?.type === 'resume' || (this.handshake?.type === 'watch' && current.code)) {
        this.status('reconnecting')
        this.retry = window.setTimeout(() => {
          if (this.handshake) this.open(this.handshake, true)
        }, 1500)
      } else {
        this.reset()
        set({ error: 'Couldn’t connect. Check your connection and try again.' })
      }
    }
    if (import.meta.env.VITE_STATIC === 'true') {
      void import('./peer.ts')
        .then(({ openPeer }) => {
          if (version !== this.generation) return
          this.peer = openPeer(handshake, receive, lost)
        })
        .catch(() =>
          receive({
            type: 'error',
            message: 'Couldn’t start direct play. Check your connection and reload.',
            fatal: true,
          }),
        )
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
      set({
        status: 'idle',
        seat: null,
        code: '',
        game: null,
        strokes: [],
        players: [false, false],
        miss: '',
      })
      publish()
    }
  }
}
const room = new Connection()
const mirror = new Connection(true)
onCast(() => {
  if (castActive()) publish()
})

export function connect(request: Join) {
  set({ error: '' })
  if (!navigator.onLine) {
    set({ error: 'Connect to the internet to use another screen.' })
    return
  }
  if (request.type === 'mirror') {
    if (!mirror.handshake) mirror.open(request)
  } else if (!room.handshake) room.open(request)
}
export function stopMirror() {
  mirror.reset()
}
export function clearError() {
  set({ error: '' })
}
export function leave() {
  stopCast()
  room.reset()
  stopMirror()
  remember('dd-local', null)
  set(initial)
  if (location.search) history.replaceState({}, '', location.pathname)
}
export function start(names: [string, string], difficulty: Difficulty, rounds: number) {
  const game = createGame(names, difficulty, rounds)
  set({ game, strokes: [], miss: '', error: '' })
  remember('dd-local', { game, strokes: [] })
  publish()
}
export function replay() {
  const { game, seat } = current
  if (seat !== null) room.send({ type: 'replay' })
  else if (game) start(game.names, game.difficulty, game.rounds)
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
    const strokes = next.phase === 'handoff' ? [] : current.strokes
    set({ game: next, strokes, miss: '', error: '' })
    remember('dd-local', { game: next, strokes })
    publish()
  }
}
export function draw(ink: Ink) {
  if (current.game?.phase !== 'drawing') return
  set({ strokes: addInk(current.strokes, ink) })
  room.send({ type: 'ink', ink })
  mirror.send({ type: 'ink', ink })
}

function persistDrawing() {
  const { game, strokes, seat } = current
  if (game?.phase === 'drawing' && seat === null) remember('dd-local', { game, strokes })
}
export function restore(query: URLSearchParams) {
  window.addEventListener('pagehide', persistDrawing)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) persistDrawing()
    else if (current.game?.phase === 'drawing' && current.seat === null) act({ type: 'timeout' })
  })
  if (query.has('tv')) {
    const code = query.get('tv')
    if (code) connect({ type: 'watch', code })
    return
  }
  if (query.has('join')) return
  const local = read('dd-local')
  const seat = read('dd-seat')
  const screen = read('dd-screen')
  if (seat) room.open(seat, true)
  else if (local?.game) {
    set({ game: local.game, strokes: local.strokes })
    if (local.game.phase === 'drawing') act({ type: 'timeout' })
  }
  if (screen) mirror.open(screen, true)
}
