import { Peer, type DataConnection } from 'peerjs'
import {
  applyAction,
  createGame,
  publicGame,
  validateName,
  validateNames,
  validateOptions,
  type Game,
} from './game.ts'
import type { Ink, Join, Request, Response, Stroke } from './protocol.ts'

type Host = {
  code: string
  token: string
  guest: string
  setup: Extract<Join, { type: 'create' | 'mirror' }>
  game: Game | null
  strokes: Stroke[]
}
type Receiver = (response: Response) => void
type Visitor = 1 | 'tv'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const prefix = 'doodle-dash-v1-'
const hostKey = (code: string) => prefix + code

function random(length: number) {
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), (byte) => alphabet[byte % 32]).join('')
}

// Only the hosting tab retains the private deck. Never send its resume token over WebRTC.
function hostFor(request: Join): Host | null {
  if (request.type === 'create' || request.type === 'mirror') {
    if (request.type === 'create') {
      const error = validateName(request.name) || validateOptions(request.difficulty, request.rounds)
      if (error) throw new RangeError(error)
    }
    return {
      code: random(5),
      token: 'host-' + random(32),
      guest: '',
      setup: request,
      game: null,
      strokes: [],
    }
  }
  if (request.type !== 'resume' || !request.token.startsWith('host-')) return null
  try {
    const saved: Host = JSON.parse(sessionStorage.getItem(hostKey(request.code)) || 'null')
    if (saved?.token === request.token && saved.code === request.code) return saved
  } catch {
    // Storage can be disabled in a private browser.
  }
  throw new RangeError('This room has closed. Create a new room to play again.')
}

function points(data: number[]) {
  return (
    Array.isArray(data) &&
    data.length > 0 &&
    data.length % 2 === 0 &&
    data.every((v, i) => Number.isFinite(v) && v >= 0 && v <= (i % 2 ? 750 : 1000))
  )
}

function stroke(line: Stroke) {
  return (
    line &&
    typeof line.color === 'string' &&
    /^#[a-f\d]{6}$/i.test(line.color) &&
    Number.isFinite(line.width) &&
    line.width >= 1 &&
    line.width <= 100 &&
    points(line.points)
  )
}

function validInk(ink: Ink) {
  return ink?.type === 'stroke'
    ? stroke(ink.stroke)
    : ink?.type === 'extend'
      ? points(ink.points)
      : ink?.type === 'clear' || ink?.type === 'undo'
}

function isPair(data: number[]) {
  return Array.isArray(data) && data.length === 2 && data.every((v) => Number.isSafeInteger(v) && v >= 0)
}

function validResponse(data: Response) {
  switch (data?.type) {
    case 'state': {
      const { game, now, strokes } = data
      if (!Number.isFinite(now) || !Array.isArray(strokes) || strokes.length > 3000 || !strokes.every(stroke))
        return false
      return (
        game === null ||
        (game &&
          !validateNames(game.names) &&
          !validateOptions(game.difficulty, game.rounds) &&
          isPair(game.scores) &&
          isPair(game.earned) &&
          Number.isInteger(game.turn) &&
          game.turn >= 0 &&
          game.turn < game.rounds * 2 &&
          Number.isFinite(game.deadline) &&
          ['handoff', 'choose', 'drawing', 'result', 'finished'].includes(game.phase) &&
          typeof game.correct === 'boolean' &&
          typeof game.word === 'string' &&
          game.word.length <= 100 &&
          Array.isArray(game.choices) &&
          game.choices.length <= 3 &&
          game.choices.every((word) => typeof word === 'string' && word.length <= 100))
      )
    }
    case 'ink':
      return validInk(data.ink)
    case 'miss':
      return typeof data.text === 'string' && data.text.length <= 100
    case 'presence':
      return (
        Array.isArray(data.players) &&
        data.players.length === 2 &&
        data.players.every((v) => typeof v === 'boolean') &&
        Number.isInteger(data.viewers)
      )
    case 'error':
      return typeof data.message === 'string' && data.message.length <= 200 && typeof data.fatal === 'boolean'
    default:
      return false
  }
}

function sendTo(connection: DataConnection, message: Request | Response) {
  // PeerJS's binary serializer chunks larger board snapshots. Use a JSON string
  // inside it so the receiving end can cap the size before decoding any objects.
  if (connection.open) connection.send(JSON.stringify(message))
}

function startRoom(host: Host, receive: Receiver) {
  const clients = new Map<DataConnection, Visitor>()
  const mirror = host.setup.type === 'mirror'
  let clock: number | undefined
  let checkpoint: number | undefined
  let closed = false
  let coordinates = host.strokes.reduce((count, line) => count + line.points.length, 0)

  function save() {
    clearTimeout(checkpoint)
    checkpoint = undefined
    if (closed) return
    try {
      sessionStorage.setItem(hostKey(host.code), JSON.stringify(host))
    } catch {
      // The current match still works without refresh recovery.
    }
  }
  function presence() {
    const guest = [...clients.values()].includes(1)
    const data: Response = { type: 'presence', players: [true, guest], viewers: clients.size - Number(guest) }
    receive(data)
    for (const client of clients.keys()) sendTo(client, data)
  }
  function state(viewer: Visitor | 0): Response {
    return {
      type: 'state',
      game: host.game && publicGame(host.game, viewer),
      strokes: viewer === 0 ? structuredClone(host.strokes) : host.strokes,
      now: Date.now(),
    }
  }
  function sync() {
    clearTimeout(clock)
    if (!mirror && host.game?.phase === 'drawing') {
      clock = window.setTimeout(expire, Math.max(1, host.game.deadline - Date.now()))
    }
    save()
    if (!mirror) receive(state(0))
    for (const [client, role] of clients) sendTo(client, state(role))
  }
  function expire() {
    if (!closed && !mirror && host.game?.phase === 'drawing') {
      applyAction(host.game, { type: 'timeout' })
      sync()
    }
  }
  function close(end: boolean) {
    if (closed) return
    if (!end) save()
    closed = true
    clearTimeout(clock)
    clearTimeout(checkpoint)
    window.removeEventListener('pagehide', save)
    window.removeEventListener('pageshow', expire)
    if (end) {
      try {
        sessionStorage.removeItem(hostKey(host.code))
      } catch {
        /* Storage disabled. */
      }
      for (const client of clients.keys()) {
        sendTo(client, { type: 'error', message: 'The host closed this room.', fatal: true })
      }
    }
    clients.clear()
  }

  function play(message: Request, from?: DataConnection) {
    if (closed) return
    if (from && clients.get(from) !== 1) return
    if (message.type === 'leave') {
      close(true)
      if (from) receive({ type: 'error', message: 'The other player left the game.', fatal: true })
      return
    }
    if (mirror && !from && message.type === 'publish') {
      host.game = message.game && publicGame(message.game, 'tv')
      host.strokes = structuredClone(message.strokes)
      coordinates = host.strokes.reduce((n, line) => n + line.points.length, 0)
      return sync()
    }
    const game = host.game
    if (!game) return
    const artist = mirror || game.turn % 2 === Number(!!from)
    if (!mirror && game.phase === 'drawing' && Date.now() >= game.deadline) return expire()
    if (message.type === 'ink' && artist && game.phase === 'drawing') {
      const { ink } = message
      if (!validInk(ink)) return
      const lines = host.strokes
      if (ink.type === 'clear') {
        lines.length = coordinates = 0
      } else if (ink.type === 'undo') {
        coordinates -= lines.pop()?.points.length ?? 0
      } else {
        const pts = ink.type === 'stroke' ? ink.stroke.points : ink.points
        if (coordinates + pts.length > 120_000) return
        if (ink.type === 'stroke') {
          if (lines.length >= 3000) return
          lines.push({ color: ink.stroke.color, width: ink.stroke.width, points: [...pts] })
        } else {
          const line = lines.at(-1)
          if (!line) return
          for (const pt of pts) line.points.push(pt)
        }
        coordinates += pts.length
      }
      checkpoint ??= window.setTimeout(save, 500)
      if (from) receive({ type: 'ink', ink })
      for (const client of clients.keys()) if (client !== from) sendTo(client, message)
      return
    }
    if (mirror) return
    if (message.type === 'replay' && !from && game.phase === 'finished') {
      host.game = createGame(game.names, game.difficulty, game.rounds)
    } else if (message.type === 'action' && message.action) {
      const { action } = message
      if (action.type === 'guess') {
        if (artist || typeof action.text !== 'string' || !action.text.trim() || action.text.length > 100)
          return
      } else if (!artist && action.type !== 'next' && action.type !== 'timeout') return
      if (!applyAction(game, action)) {
        if (action.type === 'guess' && game.phase === 'drawing') {
          const miss: Response = { type: 'miss', text: action.text.trim() }
          receive(miss)
          for (const [client, role] of clients) if (role === 1) sendTo(client, miss)
        }
        return
      }
    } else return
    if (host.game?.phase === 'handoff') host.strokes.length = coordinates = 0
    sync()
  }

  function accept(client: DataConnection) {
    const drop = () => {
      if (clients.delete(client) && !closed) presence()
      client.close()
    }
    const timer = window.setTimeout(drop, 15_000)
    client.on('error', drop)
    client.on('close', () => {
      clearTimeout(timer)
      if (clients.delete(client) && !closed) presence()
    })
    client.on('data', (raw) => {
      if (closed || typeof raw !== 'string' || raw.length > 65536) return drop()
      try {
        const data = JSON.parse(raw) as Request
        if (clients.has(client)) {
          if (data.type === 'leave' && clients.get(client) === 'tv') return drop()
          return play(data, client)
        }
        if (!('code' in data) || data.code !== host.code) return drop()
        let role: Visitor
        if (data.type === 'watch') {
          if (clients.size >= 8) throw new RangeError('Too many screens are watching.')
          role = 'tv'
        } else if (data.type === 'join' && host.setup.type === 'create') {
          if (host.game) throw new RangeError('This room already has two players.')
          const { name, difficulty, rounds } = host.setup
          host.game = createGame([name, data.name], difficulty, rounds)
          host.guest = 'guest-' + random(32)
          role = 1
        } else if (data.type === 'resume' && host.guest && data.token === host.guest) {
          for (const [prior, seat] of clients) {
            if (seat === 1) {
              clients.delete(prior)
              sendTo(prior, { type: 'error', message: 'Your seat was reopened.', fatal: true })
              window.setTimeout(() => prior.close(), 100)
            }
          }
          role = 1
        } else throw new RangeError('Your seat is unavailable.')
        clearTimeout(timer)
        clients.set(client, role)
        sendTo(client, { type: 'welcome', code: host.code, role, token: role === 1 ? host.guest : '' })
        if (data.type === 'join') sync()
        else sendTo(client, state(role))
        presence()
      } catch (error) {
        sendTo(client, {
          type: 'error',
          message: error instanceof RangeError ? error.message : 'Invalid room message.',
          fatal: true,
        })
        window.setTimeout(drop, 100)
      }
    })
  }

  window.addEventListener('pagehide', save)
  window.addEventListener('pageshow', expire)
  if (host.game?.phase === 'drawing' && !mirror) applyAction(host.game, { type: 'timeout' })
  function start() {
    receive({ type: 'welcome', role: mirror ? 'mirror' : 0, code: host.code, token: host.token })
    sync()
    presence()
  }
  return { start, accept, play, close }
}

/** PeerServer only introduces browsers. All names, prompts and strokes travel
 * over their ordered WebRTC data channel, after it opens. */
export function openPeer(request: Join, receive: Receiver, lost: () => void) {
  let peer: Peer | undefined
  let room: ReturnType<typeof startRoom> | undefined
  let link: DataConnection | undefined
  let closed = false
  let ready = false
  let attempts = 0
  let retry: number | undefined
  const timeout = window.setTimeout(() => fail('Couldn’t connect. Check the room code and network.'), 20_000)

  function close(flush = false) {
    if (closed) return
    closed = true
    clearTimeout(timeout)
    clearTimeout(retry)
    room?.close(false)
    const current = peer
    if (flush) window.setTimeout(() => current?.destroy(), 150)
    else current?.destroy()
  }
  function fail(message: string) {
    if (closed) return
    close()
    receive({ type: 'error', message, fatal: true })
  }
  function disconnected() {
    if (closed) return
    close()
    lost()
  }

  function dial() {
    if (closed) return
    try {
      const host = hostFor(request)
      const code = host?.code ?? ('code' in request ? request.code.trim().toUpperCase() : '')
      if (!/^[A-Z2-9]{5}$/.test(code)) return fail('Enter a five-character room code.')
      if (!('RTCPeerConnection' in window)) return fail('This browser can’t connect to another screen.')
      const client = new Peer(host ? hostKey(code) : prefix + random(24), { secure: true, debug: 0 })
      peer = client
      function current() {
        return !closed && peer === client
      }
      client.on('connection', (incoming) => {
        if (current() && room) room.accept(incoming)
        else incoming.close()
      })
      client.on('call', (call) => call.close())
      client.on('open', () => {
        if (!current() || ready) return
        if (host) {
          clearTimeout(timeout)
          ready = true
          room = startRoom(host, receive)
          room.start()
          return
        }
        const channel = client.connect(hostKey(code), { reliable: true })
        link = channel
        channel.on('open', () => {
          if (current() && 'code' in request) sendTo(channel, { ...request, code })
        })
        channel.on('data', (raw) => {
          if (!current()) return
          try {
            if (typeof raw !== 'string' || raw.length > 2_000_000) return fail('Invalid room data.')
            const data = JSON.parse(raw) as Response
            if (
              data.type === 'welcome' &&
              !ready &&
              data.code === code &&
              (request.type === 'watch'
                ? data.role === 'tv'
                : data.role === 1 && /^guest-[A-Z2-9]{32}$/.test(data.token))
            ) {
              clearTimeout(timeout)
              ready = true
            } else if (!validResponse(data) || (!ready && data.type !== 'error')) {
              return fail('Invalid room data.')
            }
            if (data.type === 'error' && data.fatal) return fail(data.message)
            receive(data)
          } catch {
            fail('Invalid room data.')
          }
        })
        channel.on('error', () => {
          if (current()) disconnected()
        })
        channel.on('close', () => {
          if (current()) disconnected()
        })
      })
      client.on('error', (err) => {
        if (!current()) return
        // A failed incoming negotiation must not end an existing match.
        if (ready && host && (err.type === 'webrtc' || err.type === 'peer-unavailable')) return
        if (ready) return disconnected()
        if (err.type === 'peer-unavailable' || err.type === 'unavailable-id') {
          if ((request.type !== 'join' || attempts < 1) && attempts++ < 6) {
            peer = undefined
            client.destroy()
            retry = window.setTimeout(dial, 1250)
            return
          }
          return fail('Room not found. Check the code and try again.')
        }
        fail('Couldn’t reach the game service. Check your internet connection.')
      })
      client.on('disconnected', () => {
        if (current()) disconnected()
      })
      client.on('close', () => {
        if (current()) disconnected()
      })
    } catch (error) {
      fail(error instanceof RangeError ? error.message : 'This browser can’t connect to another screen.')
    }
  }

  queueMicrotask(dial)
  return {
    send(message: Request) {
      if (closed) return
      if (room) room.play(message)
      else if (link?.open && ready) sendTo(link, message)
      if (message.type === 'leave') close(true)
    },
    close() {
      close()
    },
  }
}
