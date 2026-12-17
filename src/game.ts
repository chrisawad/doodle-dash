import { words } from './words.ts'
import type { ReplaySpeed } from './replay.ts'

export type Difficulty = keyof typeof words
export type GameSettings = { difficulty: Difficulty; rounds: number; turnSeconds: number }
export const TURN_SECONDS = 60
export const MAX_TURN_SECONDS = 3600
export const MAX_PLAYERS = 8

export type Game = {
  fun?: true
  turnSeconds?: number
  revealed?: true
  names: string[]
  queue?: string[]
  scores: number[]
  difficulty: Difficulty
  rounds: number
  turn: number
  phase: 'handoff' | 'choose' | 'drawing' | 'result' | 'finished'
  choices: string[]
  word: string
  deadline: number
  drawingStartedAt?: number
  drawingMs?: number
  replaySpeed?: ReplaySpeed // Only included in the sharing device's TV snapshot.
  correct: boolean
  earned: number[]
  deck?: string[]
}

export type Action =
  | { type: 'ready' }
  | { type: 'pick'; index: number }
  | { type: 'guess'; text: string }
  | { type: 'solved'; guesser?: number }
  | { type: 'reveal' }
  | { type: 'timeout' }
  | { type: 'next' }

export function normalizeName(value: string): string {
  return typeof value === 'string'
    ? value
        .normalize('NFC')
        .replace(/\s+/g, ' ')
        .replace(/[\p{Cc}\u200b\u202a-\u202e\u2066-\u2069]/gu, '')
        .trim()
    : ''
}

export function validateName(name: string): string {
  const normalized = normalizeName(name)
  if (!/[^\p{Cf}\s]/u.test(normalized)) return 'Enter a name.'
  if (Array.from(normalized).length > 16) return 'Use up to 16 characters per name.'
  return ''
}

export function validateNames(names: string[]): string {
  if (!Array.isArray(names) || names.length < 2) return 'Enter both names.'
  if (names.length > MAX_PLAYERS) return `A game can have up to ${MAX_PLAYERS} players.`
  const seen = new Set<string>()
  for (const name of names) {
    const error = validateName(name)
    if (error) return error
    const key = normalizeName(name).toLowerCase()
    if (seen.has(key)) return names.length === 2 ? 'Choose two different names.' : 'That name is taken.'
    seen.add(key)
  }
  return ''
}

export function validateOptions(difficulty: Difficulty, rounds: number, turnSeconds = TURN_SECONDS): string {
  if (typeof difficulty !== 'string' || !Object.hasOwn(words, difficulty)) return 'Invalid difficulty.'
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 10) return 'Choose 1 to 10 rounds.'
  if (!validTimer(turnSeconds)) return 'Invalid timer length.'
  return ''
}

function normalizeGuess(value: string): string {
  return value
    .normalize('NFKD')
    .trim()
    .toLowerCase()
    .replace(/^(?:a|an|the)\s+/, '')
    .replace(/[^a-z0-9]/g, '')
}

function shuffledDeck(difficulty: Difficulty, remaining: string[] = []) {
  // Keep the last one or two unused prompts on top when a large group
  // exhausts the pack. No prompt can appear twice in the same set of three.
  const deck = words[difficulty].filter((word) => !remaining.includes(word))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const swap = deck[i]!
    deck[i] = deck[j]!
    deck[j] = swap
  }
  return deck.concat(remaining)
}

export function createGame(names: string[], difficulty: Difficulty, rounds = 3, turnSeconds = TURN_SECONDS): Game {
  const error = validateNames(names) || validateOptions(difficulty, rounds, turnSeconds)
  if (error) throw new RangeError(error)
  return { ...initialGame(names.map(normalizeName), difficulty, rounds), turnSeconds }
}

// A host can bring queued players in early, but can change the rules only at final scores.
export function createRematch(game: Game, settings?: GameSettings): Game | null {
  if (game.fun || (game.phase !== 'finished' && !game.queue?.length)) return null
  if (settings !== undefined) {
    if (game.phase !== 'finished' || settings?.turnSeconds === undefined) return null
    if (validateOptions(settings.difficulty, settings.rounds, settings.turnSeconds)) return null
  }
  const { difficulty, rounds, turnSeconds } = settings ?? game
  return createGame([...game.names, ...(game.queue ?? [])], difficulty, rounds, turnSeconds)
}

// Older saved games have no duration. Only Just for fun can be untimed.
export const turnDuration = (game: Game) => game.turnSeconds ?? (game.fun ? 0 : TURN_SECONDS)

// A correct answer awards points to both the artist and the guesser.
export function correctGuesser(game: Game): number {
  if (game.phase !== 'result' || !game.correct || game.fun) return -1
  const artist = game.turn % game.names.length
  return game.earned.findIndex((points, i) => i !== artist && points > 0)
}

function validTimer(seconds: number | undefined) {
  return seconds === undefined || (Number.isInteger(seconds) && seconds >= 1 && seconds <= MAX_TURN_SECONDS)
}

export function createFunGame(difficulty: Difficulty, turnSeconds?: number): Game {
  if (typeof difficulty !== 'string' || !Object.hasOwn(words, difficulty)) throw new RangeError('Invalid difficulty.')
  if (!validTimer(turnSeconds)) throw new RangeError('Invalid timer length.')
  return { ...initialGame([], difficulty, 0), fun: true, turnSeconds }
}

// Only a shared phone can start this mode. Its TV gets no seats or leaderboard.
export function isFunDisplay(game: Game): boolean {
  const empty = (values: unknown) => Array.isArray(values) && values.length === 0
  return (
    game.fun === true &&
    empty(game.names) && empty(game.scores) && empty(game.earned) &&
    (game.queue === undefined || empty(game.queue)) &&
    typeof game.difficulty === 'string' && Object.hasOwn(words, game.difficulty) &&
    game.rounds === 0 && Number.isSafeInteger(game.turn) && game.turn >= 0 &&
    ['handoff', 'choose', 'drawing', 'result'].includes(game.phase) &&
    validTimer(game.turnSeconds) &&
    (game.turnSeconds && game.phase === 'drawing'
      ? Number.isFinite(game.deadline) && game.deadline > 0
      : game.deadline === 0) &&
    typeof game.correct === 'boolean' &&
    (!game.correct || game.phase === 'result') &&
    (game.phase !== 'result' || game.correct || game.revealed === true || game.turnSeconds !== undefined) &&
    (game.revealed === undefined || (game.revealed === true && game.phase === 'result' && !game.correct)) &&
    typeof game.word === 'string' && game.word.length <= 100
  )
}

function initialGame(names: string[], difficulty: Difficulty, rounds: number): Game {
  return {
    names,
    difficulty,
    rounds,
    deck: shuffledDeck(difficulty),
    scores: names.map(() => 0),
    turn: 0,
    phase: 'handoff',
    choices: [],
    word: '',
    deadline: 0,
    correct: false,
    earned: names.map(() => 0),
  }
}

export function queuePlayer(game: Game, name: string): void {
  const error = validateNames([...game.names, ...(game.queue ?? []), name])
  if (error) throw new RangeError(error)
  game.queue ??= []
  game.queue.push(normalizeName(name))
}

function handoff(game: Game) {
  game.phase = 'handoff'
  delete game.revealed
  game.choices = []
  game.word = ''
  game.deadline = 0
  game.earned.fill(0)
  game.correct = false
}

// Waiting seats follow active seats. Removing one never changes turn order.
export function dropPlayer(game: Game, index: number): void {
  const count = game.names.length
  if (!Number.isInteger(index) || index < 0 || index >= count + (game.queue?.length ?? 0))
    throw new RangeError('Unknown player.')
  if (index >= count) {
    game.queue?.splice(index - count, 1)
    return
  }
  if (count <= 2) throw new RangeError('At least two players are needed.')
  const round = Math.floor(game.turn / count)
  const artist = game.turn % count
  game.names.splice(index, 1)
  game.scores.splice(index, 1)
  game.earned.splice(index, 1)
  // If the artist leaves, the next artist takes that same index. At the
  // end of the lineup this automatically rolls over to the next round.
  game.turn = round * game.names.length + artist - Number(index < artist)
  if (index === artist) {
    handoff(game)
    if (game.turn === game.rounds * game.names.length) {
      game.turn--
      game.phase = 'finished'
    }
  }
}

// Time the art itself, excluding time spent reading results or picking a word.
function finishDrawing(game: Game, now: number) {
  if (game.deadline) {
    const limit = turnDuration(game) * 1000
    game.drawingMs = Math.max(0, limit - Math.max(0, game.deadline - now))
  } else if (game.drawingStartedAt !== undefined) {
    game.drawingMs = Math.max(0, now - game.drawingStartedAt)
  }
  delete game.drawingStartedAt
  game.deadline = 0
  game.phase = 'result'
}

// The caller authorizes the player. A false return always leaves state untouched.
export function applyAction(game: Game, action: Action, now = Date.now(), from?: number): boolean {
  if (!action || !Number.isFinite(now)) return false
  const count = game.names.length
  const artist = game.fun ? -1 : game.turn % count
  if (from !== undefined) {
    if (!Number.isInteger(from) || from < 0 || from >= count) return false
    if (from !== artist && (action.type === 'ready' || action.type === 'pick' || action.type === 'solved'))
      return false
  }
  switch (game.phase) {
    case 'handoff':
      if (action.type !== 'ready' || !game.deck) return false
      if (game.deck.length < 3) game.deck = shuffledDeck(game.difficulty, game.deck)
      game.choices = game.deck.splice(-3)
      game.phase = 'choose'
      return true
    case 'choose': {
      if (action.type !== 'pick' || !Number.isInteger(action.index)) return false
      const word = game.choices[action.index]
      if (!word) return false
      game.word = word
      game.choices = []
      const duration = turnDuration(game)
      delete game.drawingMs
      if (!duration) game.drawingStartedAt = now
      game.deadline = duration ? now + duration * 1000 : 0
      game.phase = 'drawing'
      return true
    }
    case 'drawing': {
      if (game.fun) {
        const expired = game.deadline > 0 && now >= game.deadline
        if (!expired && action.type !== 'solved' && action.type !== 'reveal') return false
        if (!expired && action.type === 'reveal') game.revealed = true
        game.correct = !expired && action.type === 'solved'
        finishDrawing(game, now)
        return true
      }
      // A late answer loses even if the timer callback hasn't run yet.
      const duration = turnDuration(game)
      const remaining = Math.min(duration, Math.ceil((game.deadline - now) / 1000))
      if (remaining > 0) {
        let guesser = (artist + 1) % count
        if (action.type === 'guess') {
          if (typeof action.text !== 'string' || normalizeGuess(action.text) !== normalizeGuess(game.word))
            return false
          if (from !== undefined) guesser = from
        } else if (action.type === 'solved') {
          if (action.guesser !== undefined) guesser = action.guesser
        } else return false
        if (!Number.isInteger(guesser) || guesser < 0 || guesser >= count || guesser === artist) return false
        game.earned[artist] = 50
        // Extra drawing time extends the deadline, never the speed bonus.
        const elapsed = duration - remaining
        game.earned[guesser] = 100 + Math.max(0, Math.min(duration, 60) - elapsed)
        game.scores[artist] += game.earned[artist]
        game.scores[guesser] += game.earned[guesser]
      }
      game.correct = remaining > 0
      finishDrawing(game, now)
      return true
    }
    case 'result':
      if (action.type !== 'next') return false
      if (!game.fun && game.turn + 1 === game.rounds * count) {
        game.phase = 'finished'
      } else {
        game.turn++
        handoff(game)
      }
      return true
    case 'finished':
      return false
  }
}

// Send a detached snapshot, with nothing that could reveal an upcoming prompt.
export function publicGame(game: Game, viewer: number | 'tv'): Game {
  const artist = !game.fun && viewer === game.turn % game.names.length
  const reveal = game.phase === 'result' || game.phase === 'finished'
  const { deck: _deck, drawingStartedAt: _started, ...state } = game
  return {
    ...state,
    names: [...game.names],
    ...(game.queue && { queue: [...game.queue] }),
    scores: [...game.scores],
    earned: [...game.earned],
    choices: artist && game.phase === 'choose' ? [...game.choices] : [],
    word: reveal || (artist && game.phase === 'drawing') ? game.word : '',
  }
}
