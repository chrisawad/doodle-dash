import { randomBytes, randomInt } from 'node:crypto'
import { createServer as httpServer, type IncomingMessage } from 'node:http'
import { fileURLToPath, pathToFileURL } from 'node:url'
import express from 'express'
import { WebSocket, WebSocketServer } from 'ws'
import {
  applyAction,
  createGame,
  createRematch,
  dropPlayer,
  isFunDisplay,
  MAX_PLAYERS,
  normalizeName,
  publicGame,
  queuePlayer,
  TURN_SECONDS,
  turnDuration,
  validateName,
  validateNames,
  validateOptions,
  type Game,
} from '../src/game.ts'
import type { Ink, Request, Response, Role, Stroke } from '../src/protocol.ts'
import { replaySpeed } from '../src/replay.ts'
import { registerCast } from './cast.ts'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const maxStrokes = 3000
const maxCoordinates = 120_000
const roomLifetime = 2 * 60 * 60 * 1000

function allowedOrigin({ headers }: IncomingMessage) {
  // Native clients can omit Origin. Browsers always send it on WebSocket upgrades.
  if (headers.origin === undefined) return true
  const origin = URL.parse(headers.origin)
  if (!origin || !['http:', 'https:'].includes(origin.protocol)) return false
  const host = headers.host?.toLowerCase()
  const forwarded = headers['x-forwarded-host']?.toString().split(',')[0].trim().toLowerCase()
  const devHost = /^(localhost|127\.0\.0\.1|\[::1\]):(3000|5173|4173)$/
  return (
    origin.host === host ||
    origin.host === forwarded ||
    (devHost.test(origin.host) && devHost.test(host ?? ''))
  )
}

type Room = {
  code: string
  public: boolean
  invite?: string
  host?: Pick<Game, 'rounds' | 'difficulty' | 'turnSeconds'> & { name: string }
  tokens: Map<string, Role>
  clients: Map<WebSocket, Role>
  casting: WeakSet<WebSocket>
  game: Game | null
  strokes: Stroke[]
  coordinates: number
  lastActive: number
  timer?: NodeJS.Timeout
}

function send(socket: WebSocket, data: Response) {
  if (socket.readyState !== WebSocket.OPEN) return
  if (socket.bufferedAmount > 4 * 1024 * 1024) return socket.terminate()
  socket.send(JSON.stringify(data))
}

function error(socket: WebSocket, message: string, fatal = false) {
  send(socket, { type: 'error', message, fatal })
  if (fatal) socket.close(4000)
}

function roster(game: Game) {
  return [...game.names, ...(game.queue ?? [])]
}

// A resumed seat gets a new connection and must signal its own Cast session.
function hasCastAudio(room: Room) {
  for (const client of room.clients.keys()) {
    if (room.casting.has(client) && client.readyState === WebSocket.OPEN) return true
  }
  return false
}

function presence(room: Room) {
  const roles = [...room.clients.values()]
  const count = room.game ? roster(room.game).length : 2
  const players = Array.from(
    { length: count },
    (_, i) => roles.includes(i) || (i === 0 && roles.includes('mirror')),
  )
  const viewers = roles.filter((role) => role === 'tv').length
  const castAudio = hasCastAudio(room)
  for (const client of room.clients.keys()) send(client, { type: 'presence', players, viewers, castAudio })
}

function snapshot(room: Room, socket: WebSocket, role: Role) {
  const seat = typeof role === 'number' ? role : undefined
  const game =
    room.game && publicGame(room.game, seat !== undefined && seat < room.game.names.length ? seat : 'tv')
  send(socket, {
    type: 'state', game, seat, invite: room.invite, strokes: room.strokes, now: Date.now(),
    castAudio: hasCastAudio(room),
  })
}

function sync(room: Room) {
  for (const [client, role] of room.clients) {
    if (role !== 'mirror') snapshot(room, client, role)
  }
}

function clearBoard(room: Room) {
  room.strokes = []
  room.coordinates = 0
}

function validPoints(points: number[]) {
  return (
    Array.isArray(points) &&
    points.length > 0 &&
    points.length % 2 === 0 &&
    points.length <= maxCoordinates &&
    points.every((v, i) => Number.isFinite(v) && v >= 0 && v <= (i % 2 ? 750 : 1000))
  )
}

function cleanStroke(stroke: Stroke): Stroke {
  if (
    !stroke ||
    typeof stroke.color !== 'string' ||
    !/^#[0-9a-f]{6}$/i.test(stroke.color) ||
    !Number.isFinite(stroke.width) ||
    stroke.width < 1 ||
    stroke.width > 100 ||
    !validPoints(stroke.points)
  )
    throw new RangeError('Invalid stroke.')
  return { color: stroke.color, width: stroke.width, points: stroke.points }
}

// Save a full board for reconnects, but relay only the points added since the last frame.
function draw(room: Room, ink: Ink): Ink {
  switch (ink.type) {
    case 'clear':
      clearBoard(room)
      return { type: 'clear' }
    case 'undo':
      room.coordinates -= room.strokes.pop()?.points.length ?? 0
      return { type: 'undo' }
    case 'stroke': {
      const stroke = cleanStroke(ink.stroke)
      if (room.strokes.length >= maxStrokes || room.coordinates + stroke.points.length > maxCoordinates) {
        throw new RangeError('Board full. Clear the drawing to continue.')
      }
      room.strokes.push(stroke)
      room.coordinates += stroke.points.length
      return { type: 'stroke', stroke }
    }
    case 'extend': {
      const last = room.strokes.at(-1)
      if (!last || !validPoints(ink.points)) throw new RangeError('Invalid stroke.')
      if (room.coordinates + ink.points.length > maxCoordinates) {
        throw new RangeError('Board full. Clear the drawing to continue.')
      }
      for (const value of ink.points) last.points.push(value)
      room.coordinates += ink.points.length
      return { type: 'extend', points: ink.points }
    }
    default:
      throw new RangeError('Unknown drawing tool.')
  }
}

function validScores(points: number[], count: number) {
  return (
    Array.isArray(points) && points.length === count && points.every((v) => Number.isSafeInteger(v) && v >= 0)
  )
}

// The shared phone owns this game. Accept only fields intended for a public display.
function publish(room: Room, data: Extract<Request, { type: 'publish' }>) {
  const { game, strokes, now, invite } = data
  if (invite !== undefined && (typeof invite !== 'string' || !/^[A-Z2-9]{5}$/.test(invite)))
    throw new RangeError('Invalid TV invite.')
  if (!Array.isArray(strokes) || strokes.length > maxStrokes) throw new RangeError('Invalid board.')
  const board = strokes.map(cleanStroke)
  const coordinates = board.reduce((n, stroke) => n + stroke.points.length, 0)
  if (coordinates > maxCoordinates) throw new RangeError('Board full.')
  if (game === null) {
    room.game = null
  } else {
    const {
      names,
      scores,
      earned,
      difficulty,
      rounds,
      turn,
      phase,
      deadline,
      drawingMs,
      correct,
      word,
      queue = [],
    } = game
    if (now !== undefined && !Number.isFinite(now)) throw new RangeError('Invalid TV update.')
    if (drawingMs !== undefined && (!Number.isFinite(drawingMs) || drawingMs < 0))
      throw new RangeError('Invalid drawing duration.')
    if (game.fun !== undefined) {
      if (invite !== undefined || !isFunDisplay(game)) throw new RangeError('Invalid TV update.')
    } else if (
      validateNames(names) ||
      !Array.isArray(queue) ||
      names.length + queue.length > MAX_PLAYERS ||
      validateNames([...names, ...queue]) ||
      validateOptions(difficulty, rounds, game.turnSeconds) ||
      !validScores(scores, names.length) ||
      !validScores(earned, names.length) ||
      !Number.isInteger(turn) ||
      turn < 0 ||
      turn >= rounds * names.length ||
      !['handoff', 'choose', 'drawing', 'result', 'finished'].includes(phase) ||
      !Number.isFinite(deadline) ||
      typeof correct !== 'boolean' ||
      typeof word !== 'string' ||
      word.length > 100
    ) {
      throw new RangeError('Invalid TV update.')
    }
    const seconds = turnDuration(game)
    const remaining = Math.max(0, Math.min(seconds * 1000, deadline - (now ?? Date.now())))
    room.game = publicGame(
      {
        ...(game.fun && { fun: game.fun, revealed: game.revealed }),
        turnSeconds: seconds || undefined,
        names: names.map(normalizeName),
        queue: queue.map(normalizeName),
        scores,
        earned,
        difficulty,
        rounds,
        turn,
        phase,
        deadline: phase === 'drawing' && seconds > 0 ? Date.now() + remaining : 0,
        drawingMs,
        replaySpeed: replaySpeed(game.replaySpeed),
        correct,
        word,
        choices: [],
      },
      'tv',
    )
  }
  room.invite = invite
  room.strokes = board
  room.coordinates = coordinates
  sync(room)
}

// The server owns the clock in a direct game, including when both phones disconnect.
function update(room: Room) {
  clearTimeout(room.timer)
  const game = room.game!
  if (game.phase === 'drawing') {
    room.timer = setTimeout(
      () => {
        applyAction(game, { type: 'timeout' })
        update(room)
      },
      Math.max(1, game.deadline - Date.now()),
    )
  }
  sync(room)
}

function play(room: Room, socket: WebSocket, role: Role, data: Request) {
  if (data.type === 'castAudio') {
    if (room.public || role === 'tv' || typeof data.active !== 'boolean') return
    if (room.casting.has(socket) === data.active) return
    const wasActive = hasCastAudio(room)
    if (data.active) room.casting.add(socket)
    else room.casting.delete(socket)
    if (hasCastAudio(room) !== wasActive) presence(room)
    return
  }
  const game = room.game
  if (role === 'tv') return error(socket, 'TV screens can only watch.')
  room.lastActive = Date.now()
  if (data.type === 'publish' && role === 'mirror') return publish(room, data)
  if (!game) return error(socket, 'Waiting for the game to start.')
  if (typeof role === 'number' && role >= game.names.length)
    return error(socket, 'You’re waiting for the next game.')
  const artist = role === 'mirror' || role === game.turn % game.names.length
  if (data.type === 'ink' && artist) {
    // A few final points can still be in transit when the guesser wins.
    if (game.phase !== 'drawing') return
    if (role !== 'mirror' && Date.now() >= game.deadline) {
      applyAction(game, { type: 'timeout' })
      return update(room)
    }
    const ink = draw(room, data.ink)
    for (const client of room.clients.keys()) {
      if (client !== socket) send(client, { type: 'ink', ink })
    }
    return
  }
  if (data.type === 'replay' && role === 0) {
    const next = createRematch(game, data.settings)
    if (!next) return error(socket, 'Cannot start a new game with those settings.')
    room.game = next
    clearBoard(room)
    return update(room)
  }
  if (data.type !== 'action' || role === 'mirror') return error(socket, 'Action unavailable.')
  const { action } = data
  // Both players may tap through the same result screen simultaneously.
  if (action.type === 'next' && game.phase !== 'result') return
  if (action.type === 'guess') {
    if (artist || typeof action.text !== 'string' || !action.text.trim() || action.text.length > 100) {
      return error(socket, 'Invalid guess.')
    }
  } else if (action.type !== 'next' && action.type !== 'timeout' && !artist) {
    return error(socket, 'Only the artist can do that.')
  }
  if (applyAction(game, action, Date.now(), role)) {
    // Keep the completed drawing available for replay until the next word is picked.
    if (action.type === 'pick' && game.phase === 'drawing') clearBoard(room)
    return update(room)
  }
  if (action.type === 'guess' && game.phase === 'drawing') {
    for (const [client, player] of room.clients) {
      if (typeof player === 'number' && player < game.names.length)
        send(client, { type: 'miss', text: action.text.trim() })
    }
  } else if (action.type !== 'timeout') error(socket, 'That action is unavailable right now.')
}

export function createServer() {
  const app = express()
  const server = httpServer(app)
  const sockets = new WebSocketServer({
    server,
    path: '/play',
    maxPayload: 2 * 1024 * 1024,
    verifyClient: ({ req }: { req: IncomingMessage }) => allowedOrigin(req),
  })
  const rooms = new Map<string, Room>()

  app.disable('x-powered-by')
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' })
    if (req.method === 'POST' && !allowedOrigin(req)) return res.sendStatus(403)
    next()
  })
  server.on(
    'close',
    registerCast(app, (code) => {
      const room = rooms.get(code)
      return room?.public ? undefined : room
    }),
  )
  app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))))

  function end(room: Room, reason: string, leaving?: WebSocket) {
    clearTimeout(room.timer)
    rooms.delete(room.code)
    for (const client of room.clients.keys()) {
      if (client !== leaving) error(client, reason, true)
    }
    room.clients.clear()
    leaving?.close()
  }

  function leave(room: Room, socket: WebSocket, role: Role) {
    if (role === 'tv') return socket.close()
    const game = room.game
    if (role === 'mirror' || !game || roster(game).length <= 2)
      return end(room, 'The other player left the game.', socket)

    if (game.names.length === 2 && role < game.names.length) {
      const remaining = roster(game)
      remaining.splice(role, 1)
      room.game = createGame(remaining, game.difficulty, game.rounds, game.turnSeconds)
      clearBoard(room)
    } else {
      const artistLeft = role === game.turn % game.names.length
      dropPlayer(game, role)
      if (artistLeft) clearBoard(room)
    }
    // The token is the durable identity. Shift both live and sleeping seats,
    // so the next player assumes host duties even after a reconnect.
    for (const [token, seat] of room.tokens) {
      if (seat === role) room.tokens.delete(token)
      else if (typeof seat === 'number' && seat > role) room.tokens.set(token, seat - 1)
    }
    room.clients.delete(socket)
    for (const [client, seat] of room.clients) {
      if (typeof seat === 'number' && seat > role) room.clients.set(client, seat - 1)
    }
    socket.close()
    room.lastActive = Date.now()
    update(room)
    presence(room)
  }

  function waitingPublicRoom(data: Extract<Request, { type: 'joinPublic' }>) {
    const { name, difficulty, rounds, turnSeconds } = data
    const problem = validateName(name) || validateOptions(difficulty, rounds, turnSeconds)
    if (problem) throw new RangeError(problem)
    if (turnSeconds === undefined) throw new RangeError('Invalid timer length.')
    // Match the oldest compatible host. A started game keeps both seats even
    // if a phone goes to sleep, and an offline host cannot accept a new player.
    for (const room of rooms.values()) {
      const host = room.host
      if (!room.public || !host || room.game) continue
      if (host.difficulty !== difficulty || host.rounds !== rounds || (host.turnSeconds ?? TURN_SECONDS) !== turnSeconds)
        continue
      if (![...room.clients].some(([socket, role]) => role === 0 && socket.readyState === WebSocket.OPEN))
        continue
      if (!validateNames([host.name, name])) return room
    }
  }

  function connect(socket: WebSocket, data: Request): Room {
    let room: Room
    let role: Role
    let token = ''
    if (data.type === 'create' || data.type === 'mirror') {
      if (rooms.size >= 256) throw new RangeError('All rooms are busy. Try again later.')
      let code: string
      do {
        code = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join('')
      } while (rooms.has(code))
      room = {
        code,
        public: data.type === 'create' && data.public === true,
        tokens: new Map(),
        clients: new Map(),
        casting: new WeakSet(),
        game: null,
        strokes: [],
        coordinates: 0,
        lastActive: Date.now(),
      }
      if (data.type === 'create') {
        const { name, difficulty, rounds, turnSeconds } = data
        const problem = validateName(name) || validateOptions(difficulty, rounds, turnSeconds)
        if (problem) throw new RangeError(problem)
        room.host = { name: normalizeName(name), difficulty, rounds, turnSeconds }
      }
      role = room.host ? 0 : 'mirror'
      rooms.set(code, room)
    } else {
      if (data.type === 'joinPublic') {
        const waiting = waitingPublicRoom(data)
        if (!waiting) return connect(socket, { ...data, type: 'create', public: true })
        room = waiting
      } else {
        if (!('code' in data) || typeof data.code !== 'string') throw new RangeError('Enter a room code.')
        const existing = rooms.get(data.code.trim().toUpperCase())
        const invited = data.type === 'join' && data.invited === true
        if (!existing || (existing.public && data.type !== 'resume' && !invited))
          throw new RangeError('Room not found. Check the code and try again.')
        room = existing
      }
      if (data.type === 'watch') {
        if (room.clients.size >= 18) throw new RangeError('Too many screens are watching.')
        role = 'tv'
      } else if (data.type === 'join' || data.type === 'joinPublic') {
        if (!room.host) throw new RangeError('This is a TV code. Ask a player for an invite.')
        if (room.game) {
          role = roster(room.game).length
          queuePlayer(room.game, data.name)
        } else {
          const { name, difficulty, rounds, turnSeconds } = room.host
          room.game = createGame([name, data.name], difficulty, rounds, turnSeconds)
          role = 1
        }
      } else {
        const previous = room.tokens.get(data.token)
        if (previous === undefined) throw new RangeError('Your seat is no longer available.')
        role = previous
        token = data.token
        for (const [other, player] of room.clients) {
          if (role === player) {
            room.clients.delete(other)
            error(other, 'Your game was opened on another screen.', true)
          }
        }
      }
    }
    if (role !== 'tv') {
      token ||= randomBytes(24).toString('hex')
      room.tokens.set(token, role)
      room.lastActive = Date.now()
    }
    room.clients.set(socket, role)
    send(socket, { type: 'welcome', code: room.code, role, token, public: room.public || undefined })
    if (data.type === 'join' || data.type === 'joinPublic') sync(room)
    else snapshot(room, socket, role)
    presence(room)
    return room
  }

  const pending = new Set<WebSocket>()
  sockets.on('connection', (socket) => {
    let room: Room | undefined
    const handshake = setTimeout(() => socket.close(4000), 15_000)
    socket.on('pong', () => pending.delete(socket))
    socket.on('error', () => socket.terminate())
    socket.on('message', (raw) => {
      if (socket.readyState !== WebSocket.OPEN) return
      try {
        const data = JSON.parse(raw.toString()) as Request
        if (!room) {
          room = connect(socket, data)
          clearTimeout(handshake)
          return
        }
        const role = room.clients.get(socket)
        if (role === undefined) return
        if (data.type === 'leave') return leave(room, socket, role)
        play(room, socket, role, data)
      } catch (err) {
        error(socket, err instanceof RangeError ? err.message : 'Invalid game message.', !room)
      }
    })
    socket.on('close', () => {
      clearTimeout(handshake)
      pending.delete(socket)
      if (!room) return
      const role = room.clients.get(socket)
      // A replaced socket has already been detached from the room.
      if (role === undefined) return
      room.clients.delete(socket)
      if (role !== 'tv') room.lastActive = Date.now()
      presence(room)
    })
  })

  const maintenance = setInterval(() => {
    for (const socket of sockets.clients) {
      if (pending.has(socket)) socket.terminate()
      else {
        pending.add(socket)
        socket.ping()
      }
    }
    for (const room of rooms.values()) {
      if (Date.now() - room.lastActive > roomLifetime) end(room, 'Your room has expired.')
    }
  }, 30_000).unref()
  server.on('close', () => {
    clearInterval(maintenance)
    for (const room of rooms.values()) clearTimeout(room.timer)
    sockets.close()
  })
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3000)
  createServer().listen(port, '0.0.0.0', () => console.log(`Game server listening on port ${port}`))
}
