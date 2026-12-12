import { words } from './words.ts'

export type Difficulty = keyof typeof words
export const TURN_SECONDS = 60
export const MAX_PLAYERS = 8

export type Game = {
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
  correct: boolean
  earned: number[]
  deck?: string[]
}

export type Action =
  | { type: 'ready' }
  | { type: 'pick'; index: number }
  | { type: 'guess'; text: string }
  | { type: 'solved'; guesser?: number }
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

export function validateOptions(difficulty: Difficulty, rounds: number): string {
  if (typeof difficulty !== 'string' || !Object.hasOwn(words, difficulty)) return 'Invalid difficulty.'
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 10) return 'Choose 1 to 10 rounds.'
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

export function createGame(names: string[], difficulty: Difficulty, rounds = 3): Game {
  const error = validateNames(names) || validateOptions(difficulty, rounds)
  if (error) throw new RangeError(error)
  return {
    names: names.map(normalizeName),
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

// The caller authorizes the player. A false return always leaves state untouched.
export function applyAction(game: Game, action: Action, now = Date.now(), from?: number): boolean {
  if (!action || !Number.isFinite(now)) return false
  const count = game.names.length
  const artist = game.turn % count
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
      game.deadline = now + TURN_SECONDS * 1000
      game.phase = 'drawing'
      return true
    }
    case 'drawing': {
      // A late answer loses even if the timer callback hasn't run yet.
      const remaining = Math.min(TURN_SECONDS, Math.ceil((game.deadline - now) / 1000))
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
        game.earned[guesser] = 100 + remaining
        game.scores[artist] += game.earned[artist]
        game.scores[guesser] += game.earned[guesser]
      }
      game.correct = remaining > 0
      game.deadline = 0
      game.phase = 'result'
      return true
    }
    case 'result':
      if (action.type !== 'next') return false
      if (game.turn + 1 === game.rounds * count) {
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
  const artist = viewer === game.turn % game.names.length
  const reveal = game.phase === 'result' || game.phase === 'finished'
  const { deck: _deck, ...state } = game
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
