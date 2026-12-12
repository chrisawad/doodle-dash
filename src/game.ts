import { words } from './words.ts'

export type Difficulty = keyof typeof words
export const TURN_SECONDS = 60

export type Game = {
  names: [string, string]
  scores: [number, number]
  difficulty: Difficulty
  rounds: number
  turn: number
  phase: 'handoff' | 'choose' | 'drawing' | 'result' | 'finished'
  choices: string[]
  word: string
  deadline: number
  correct: boolean
  earned: [number, number]
  deck?: string[]
}

export type Action =
  | { type: 'ready' }
  | { type: 'pick'; index: number }
  | { type: 'guess'; text: string }
  | { type: 'solved' }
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

export function validateNames(names: [string, string]): string {
  if (!Array.isArray(names) || names.length !== 2) return 'Enter both names.'
  const error = validateName(names[0]) || validateName(names[1])
  if (error) return error
  if (normalizeName(names[0]).toLowerCase() === normalizeName(names[1]).toLowerCase()) {
    return 'Choose two different names.'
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

export function createGame(names: [string, string], difficulty: Difficulty, rounds = 3): Game {
  const error = validateNames(names) || validateOptions(difficulty, rounds)
  if (error) throw new RangeError(error)

  const deck = [...words[difficulty]]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const swap = deck[i]!
    deck[i] = deck[j]!
    deck[j] = swap
  }
  return {
    names: [normalizeName(names[0]), normalizeName(names[1])],
    difficulty,
    rounds,
    deck,
    scores: [0, 0],
    turn: 0,
    phase: 'handoff',
    choices: [],
    word: '',
    deadline: 0,
    correct: false,
    earned: [0, 0],
  }
}

// The caller authorizes the player. A false return always leaves state untouched.
export function applyAction(game: Game, action: Action, now = Date.now()): boolean {
  if (!action || !Number.isFinite(now)) return false
  switch (game.phase) {
    case 'handoff':
      if (action.type !== 'ready' || !game.deck || game.deck.length < 3) return false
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
        if (action.type === 'guess') {
          if (typeof action.text !== 'string' || normalizeGuess(action.text) !== normalizeGuess(game.word))
            return false
        } else if (action.type !== 'solved') return false
        const guessPoints = 100 + remaining
        game.earned = game.turn % 2 === 0 ? [50, guessPoints] : [guessPoints, 50]
        game.scores[0] += game.earned[0]
        game.scores[1] += game.earned[1]
      }
      game.correct = remaining > 0
      game.deadline = 0
      game.phase = 'result'
      return true
    }
    case 'result':
      if (action.type !== 'next') return false
      if (game.turn + 1 === game.rounds * 2) {
        game.phase = 'finished'
      } else {
        game.turn++
        game.phase = 'handoff'
        game.word = ''
        game.earned = [0, 0]
        game.correct = false
      }
      return true
    case 'finished':
      return false
  }
}

// Send a detached snapshot, with nothing that could reveal an upcoming prompt.
export function publicGame(game: Game, viewer: 0 | 1 | 'tv'): Game {
  const artist = viewer === game.turn % 2
  const reveal = game.phase === 'result' || game.phase === 'finished'
  const { deck: _deck, ...state } = game
  return {
    ...state,
    names: [...game.names],
    scores: [...game.scores],
    earned: [...game.earned],
    choices: artist && game.phase === 'choose' ? [...game.choices] : [],
    word: reveal || (artist && game.phase === 'drawing') ? game.word : '',
  }
}
