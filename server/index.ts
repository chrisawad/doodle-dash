import { randomBytes, randomInt } from 'node:crypto'
import { createServer as httpServer, type IncomingMessage } from 'node:http'
import { fileURLToPath, pathToFileURL } from 'node:url'
import express from 'express'
import { WebSocket, WebSocketServer } from 'ws'
import {
  applyAction,
  createGame,
  normalizeName,
  publicGame,
  TURN_SECONDS,
  validateName,
  validateNames,
  validateOptions,
  type Game,
} from '../src/game.ts'
import type { Ink, Request, Response, Role, Stroke } from '../src/protocol.ts'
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
  host?: Pick<Game, 'rounds' | 'difficulty'> & { name: string }
  tokens: Map<string, Role>
  clients: Map<WebSocket, Role>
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

function presence(room: Room) {
  const roles = [...room.clients.values()]
  const players: [boolean, boolean] = [roles.includes(0) || roles.includes('mirror'), roles.includes(1)]
  const viewers = roles.filter((role) => role === 'tv').length
  for (const client of room.clients.keys()) send(client, { type: 'presence', players, viewers })
}

function snapshot(room: Room, socket: WebSocket, role: Role) {
  const game = room.game && publicGame(room.game, role === 'mirror' ? 'tv' : role)
  send(socket, { type: 'state', game, strokes: room.strokes, now: Date.now() })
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

function validScores(points: [number, number]) {
  return (
    Array.isArray(points) && points.length === 2 && points.every((v) => Number.isSafeInteger(v) && v >= 0)
  )
}

// The shared phone owns this game. Accept only fields intended for a public display.
function publish(room: Room, data: Extract<Request, { type: 'publish' }>) {
  const { game, strokes, now } = data
  if (!Array.isArray(strokes) || strokes.length > maxStrokes) throw new RangeError('Invalid board.')
  const board = strokes.map(cleanStroke)
  const coordinates = board.reduce((n, stroke) => n + stroke.points.length, 0)
  if (coordinates > maxCoordinates) throw new RangeError('Board full.')
  if (game === null) {
    room.game = null
  } else {
    const { names, scores, earned, difficulty, rounds, turn, phase, deadline, correct, word } = game
    if (
      validateNames(names) ||
      validateOptions(difficulty, rounds) ||
      !validScores(scores) ||
      !validScores(earned) ||
      !Number.isInteger(turn) ||
      turn < 0 ||
      turn >= rounds * 2 ||
      !['handoff', 'choose', 'drawing', 'result', 'finished'].includes(phase) ||
      !Number.isFinite(deadline) ||
      (now !== undefined && !Number.isFinite(now)) ||
      typeof correct !== 'boolean' ||
      typeof word !== 'string' ||
      word.length > 100
    ) {
      throw new RangeError('Invalid TV update.')
    }
    const remaining = Math.max(0, Math.min(TURN_SECONDS * 1000, deadline - (now ?? Date.now())))
    room.game = publicGame(
      {
        names: [normalizeName(names[0]), normalizeName(names[1])],
        scores,
        earned,
        difficulty,
        rounds,
        turn,
        phase,
        deadline: phase === 'drawing' ? Date.now() + remaining : 0,
        correct,
        word,
        choices: [],
      },
      'tv',
    )
  }
  room.strokes = board
  room.coordinates = coordinates
  sync(room)
}

// The server owns the clock in a direct game, including when both phones disconnect.
function update(room: Room) {
  clearTimeout(room.timer)
  const game = room.game!
  if (game.phase === 'handoff') clearBoard(room)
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
  const game = room.game
  if (role === 'tv') return error(socket, 'TV screens can only watch.')
  room.lastActive = Date.now()
  if (data.type === 'publish' && role === 'mirror') return publish(room, data)
  if (!game) return error(socket, 'Waiting for the game to start.')
  const artist = role === 'mirror' || role === game.turn % 2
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
  if (data.type === 'replay' && role === 0 && game.phase === 'finished') {
    room.game = createGame(game.names, game.difficulty, game.rounds)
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
  if (applyAction(game, action)) return update(room)
  if (action.type === 'guess' && game.phase === 'drawing') {
    for (const [client, player] of room.clients) {
      if (typeof player === 'number') send(client, { type: 'miss', text: action.text.trim() })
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
    registerCast(app, (code) => rooms.get(code)),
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
        tokens: new Map(),
        clients: new Map(),
        game: null,
        strokes: [],
        coordinates: 0,
        lastActive: Date.now(),
      }
      if (data.type === 'create') {
        const problem = validateName(data.name) || validateOptions(data.difficulty, data.rounds)
        if (problem) throw new RangeError(problem)
        room.host = { name: normalizeName(data.name), difficulty: data.difficulty, rounds: data.rounds }
      }
      role = room.host ? 0 : 'mirror'
      rooms.set(code, room)
    } else {
      if (!('code' in data) || typeof data.code !== 'string') throw new RangeError('Enter a room code.')
      const existing = rooms.get(data.code.trim().toUpperCase())
      if (!existing) throw new RangeError('Room not found. Check the code and try again.')
      room = existing
      if (data.type === 'watch') {
        if (room.clients.size >= 18) throw new RangeError('Too many screens are watching.')
        role = 'tv'
      } else if (data.type === 'join') {
        if (!room.host || room.game) throw new RangeError('This room already has two players.')
        const { name, difficulty, rounds } = room.host
        room.game = createGame([name, data.name], difficulty, rounds)
        role = 1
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
    send(socket, { type: 'welcome', code: room.code, role, token })
    if (data.type === 'join') sync(room)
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
        if (data.type === 'leave') {
          if (role === 'tv') socket.close()
          else end(room, 'The other player left the game.', socket)
          return
        }
        play(room, socket, role, data)
      } catch (err) {
        error(socket, err instanceof RangeError ? err.message : 'Invalid game message.', !room)
      }
    })
    socket.on('close', () => {
      clearTimeout(handshake)
      pending.delete(socket)
      if (room?.clients.delete(socket)) presence(room)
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
