import { createGroupMultiplayer, type GroupRules } from '@chrisawad/multiplayer/group'
import { verifyRelayPlayer } from './turnstile.ts'
import { checkpoint, read, remember } from './recovery.ts'
import {
  applyAction,
  createGame,
  createRematch,
  dropPlayer,
  isFunDisplay,
  MAX_PLAYERS,
  TURN_SECONDS,
  publicGame,
  queuePlayer,
  validateName,
  validateNames,
  validateOptions,
  type Game,
  type GameSettings,
} from './game.ts'
import type { Board, DoodleRoom, Ink, Join, Response, Stroke } from './protocol.ts'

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

// High-frequency packets are forwarded to the rest of the room. Accept only
// the exact ink payload so no other fields can ride along to the TV.
function validInk(ink: Ink) {
  if (ink?.type === 'stroke')
    return Object.keys(ink).length === 2 && stroke(ink.stroke) && Object.keys(ink.stroke).length === 3
  if (ink?.type === 'extend') return Object.keys(ink).length === 2 && points(ink.points)
  return (ink?.type === 'clear' || ink?.type === 'undo') && Object.keys(ink).length === 1
}

function scores(data: number[], count: number) {
  return Array.isArray(data) && data.length === count && data.every((v) => Number.isSafeInteger(v) && v >= 0)
}

function validBoard({ game, strokes }: Board) {
  if (!Array.isArray(strokes) || strokes.length > 3000 || !strokes.every(stroke) ||
      strokes.reduce((n, line) => n + line.points.length, 0) > 120_000) return false
  if (game?.drawingMs !== undefined && (!Number.isFinite(game.drawingMs) || game.drawingMs < 0)) return false
  if (game?.fun !== undefined) return isFunDisplay(game)
  return (
    game === null ||
    (!!game &&
      !validateNames(game.names) &&
      (game.queue === undefined || (Array.isArray(game.queue) && !validateNames([...game.names, ...game.queue]))) &&
      !validateOptions(game.difficulty, game.rounds, game.turnSeconds) &&
      scores(game.scores, game.names.length) &&
      scores(game.earned, game.names.length) &&
      Number.isInteger(game.turn) &&
      game.turn >= 0 &&
      game.turn < game.rounds * game.names.length &&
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

function displaySafe(board: Board, viewer: number | 'tv', invite?: string) {
  if (!validBoard(board)) return false
  const { game } = board
  if (!game) return true
  if (game.deck !== undefined || game.drawingStartedAt !== undefined || !Array.isArray(game.choices)) return false
  if (game.fun && (viewer !== 'tv' || invite !== undefined)) return false
  const artist = !game.fun && viewer === game.turn % game.names.length
  const reveal = game.phase === 'result' || game.phase === 'finished'
  return ((artist && game.phase === 'choose') || !game.choices.length) &&
    (reveal || (artist && game.phase === 'drawing') || game.word === '')
}

// The board can be replaced by a rematch, a recovery or a fresh mirror.
// Cache the running total per stroke array to avoid rescanning every point.
const counts = new WeakMap<Stroke[], number>()
function draw(board: Board, seat: number | 'mirror', { ink }: DoodleRoom['stream']) {
  const { game } = board
  if (game?.phase !== 'drawing' || (seat !== 'mirror' && seat !== game.turn % game.names.length)) return false
  const lines = board.strokes
  let coordinates = counts.get(lines) ?? lines.reduce((n, line) => n + line.points.length, 0)
  if (ink.type === 'clear') {
    lines.length = coordinates = 0
  } else if (ink.type === 'undo') {
    coordinates -= lines.pop()?.points.length ?? 0
  } else {
    const pts = ink.type === 'stroke' ? ink.stroke.points : ink.points
    if (coordinates + pts.length > 120_000) return false
    if (ink.type === 'stroke') {
      if (lines.length >= 3000) return false
      lines.push({ color: ink.stroke.color, width: ink.stroke.width, points: [...pts] })
    } else {
      const line = lines.at(-1)
      if (!line) return false
      for (const pt of pts) line.points.push(pt)
    }
    coordinates += pts.length
  }
  counts.set(lines, coordinates)
  return true
}

function hasDuration(options: DoodleRoom['settings']): options is GameSettings {
  return options.turnSeconds !== undefined
}

const rules: GroupRules<DoodleRoom> = {
  namespace: 'doodle-dash',
  maxPlayers: MAX_PLAYERS,
  relayUrl: import.meta.env?.VITE_TURN_WORKER_URL,
  verifyRelay: verifyRelayPlayer,
  load: read,
  save(key, host) {
    remember(key, host)
    if (host?.setup.type === 'create') {
      checkpoint({ seat: { type: 'resume', code: host.code, token: host.token }, host })
    }
  },
  validatePlayer: ({ name }) => validateName(name),
  validateSettings: ({ difficulty, rounds, turnSeconds }) => validateOptions(difficulty, rounds, turnSeconds),
  queueKey: ({ difficulty, rounds, turnSeconds = TURN_SECONDS }) => [difficulty, rounds, turnSeconds].join('|'),
  empty: () => ({ game: null, strokes: [] }),
  restore({ setup, game, strokes, invite }) {
    const board = { game, strokes }
    if (setup.type === 'mirror') return displaySafe(board, 'tv', invite) ? board : null
    if (!validBoard(board) || game?.fun) return null
    if (game && (!Array.isArray(game.deck) || !game.deck.every(word => typeof word === 'string' && word.length <= 100))) return null
    return board
  },
  players: ({ game }) => ({ active: game?.names.length ?? 0, queued: game?.queue?.length ?? 0 }),
  start({ name, difficulty, rounds, turnSeconds }, guest) {
    return { game: createGame([name, guest.name], difficulty, rounds, turnSeconds), strokes: [] }
  },
  enqueue: ({ game }, guest) => queuePlayer(game!, guest.name),
  remove(board, index) {
    const game = board.game!
    if (index < game.names.length && game.names.length === 2) {
      const remaining = [game.names[1 - index], ...(game.queue ?? [])]
      board.game = createGame(remaining, game.difficulty, game.rounds, game.turnSeconds)
      board.strokes = []
    } else {
      if (index === game.turn % game.names.length) board.strokes = []
      dropPlayer(game, index)
    }
  },
  promote(board, next) {
    const game = board.game!
    for (const values of [game.names, game.scores, game.earned]) {
      const first = values[0]
      values[0] = values[next]
      values[next] = first
    }
    const artist = game.turn % game.names.length
    if (artist === 0) game.turn += next
    else if (artist === next) game.turn -= next
  },
  finished: ({ game }) => game?.phase === 'finished',
  restart({ game }, settings) {
    if (settings && !hasDuration(settings)) return null
    const next = createRematch(game!, settings)
    return next && { game: next, strokes: [] }
  },
  act(board, index, action) {
    const game = board.game!
    const artist = index === game.turn % game.names.length
    if (!action) return false
    if (action.type === 'guess') {
      if (artist || typeof action.text !== 'string' || !action.text.trim() || action.text.length > 100) return false
    } else if (!artist && action.type !== 'next' && action.type !== 'timeout') return false
    if (!applyAction(game, action, Date.now(), index)) {
      return action.type === 'guess' && game.phase === 'drawing'
        ? { type: 'miss', text: action.text.trim() }
        : false
    }
    // Keep the last drawing for the replay until the next word is chosen.
    if (action.type === 'pick' && game.phase === 'drawing') board.strokes = []
    return true
  },
  deadline: ({ game }) => game?.phase === 'drawing' ? game.deadline : undefined,
  expire: ({ game }) => { applyAction(game!, { type: 'timeout' }) },
  project({ game, strokes }, viewer) {
    return {
      game: game && publicGame(game, viewer),
      strokes: viewer === 0 ? structuredClone(strokes) : strokes,
    }
  },
  validView: (view, viewer) => displaySafe(view, viewer, view.invite),
  validEvent(value): value is DoodleRoom['event'] {
    const event = value as DoodleRoom['event']
    return event?.type === 'miss' && typeof event.text === 'string' && event.text.length <= 100
  },
  mirror({ game, strokes }, invite) {
    const board = { game: game && publicGame(game, 'tv'), strokes: structuredClone(strokes) }
    return displaySafe(board, 'tv', invite) ? board : null
  },
  isStream(value): value is DoodleRoom['stream'] {
    const event = value as DoodleRoom['stream']
    return event?.type === 'ink' && Object.keys(event).length === 2 && validInk(event.ink)
  },
  stream: draw,
}

const openRoom = createGroupMultiplayer(rules)

export function openPeer(
  request: Join, receive: (response: Response, pendingInk?: Ink[]) => void,
  lost: (pause?: string) => void, onRelay?: () => void,
) {
  return openRoom(request, (message, pending) => receive(message, pending?.map(({ ink }) => ink)), lost, onRelay)
}
