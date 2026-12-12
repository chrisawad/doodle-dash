import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyAction,
  createGame,
  publicGame,
  validateName,
  validateNames,
  validateOptions,
  type Difficulty,
  type Game,
} from '../src/game.ts'
import { words } from '../src/words.ts'

const start = 1_700_000_000_000

function beginDrawing(game: Game) {
  assert.equal(applyAction(game, { type: 'ready' }, start - 100_000), true)
  assert.equal(game.deadline, 0)
  assert.equal(applyAction(game, { type: 'pick', index: 1 }, start), true)
  assert.equal(game.deadline, start + 60_000)
}

test('names and options are checked before the first turn', () => {
  const game = createGame(['  Ana   María ', 'Jay'], 'easy')
  assert.deepEqual(game.names, ['Ana María', 'Jay'])
  assert.equal(game.rounds, 3)
  assert.equal(game.phase, 'handoff')
  assert.ok(validateName(' \u200B '))
  assert.ok(validateNames([' Élodie ', 'e\u0301lodie']))
  assert.ok(validateName('x'.repeat(17)))
  assert.equal(validateName('x'.repeat(16)), '')
  assert.ok(validateOptions('constructor' as Difficulty, 3))
  for (const rounds of [0, 2.5, 11, NaN]) {
    assert.throws(() => createGame(game.names, 'easy', rounds), RangeError)
  }
})

for (const difficulty of ['easy', 'medium', 'hard'] as const) {
  test(difficulty + ' offers three fresh prompts for both players every round', () => {
    const game = createGame(['Jo', 'Kai'], difficulty, 10)
    const seen = new Set<string>()
    for (let turn = 0; turn < 20; turn++) {
      assert.equal(game.turn, turn)
      assert.equal(game.phase, 'handoff')
      assert.equal(game.word, '')
      assert.deepEqual(game.earned, [0, 0])
      assert.equal(game.difficulty, difficulty)
      assert.ok(applyAction(game, { type: 'ready' }, start))
      assert.equal(game.choices.length, 3)
      for (const choice of game.choices) {
        assert.ok(words[difficulty].includes(choice))
        assert.ok(!seen.has(choice))
        seen.add(choice)
      }
      const index = turn % 3
      const choice = game.choices[index]
      assert.ok(applyAction(game, { type: 'pick', index }, start))
      assert.equal(game.word, choice)
      assert.ok(applyAction(game, { type: 'solved' }, start + 10_000))
      assert.deepEqual(game.earned, turn % 2 ? [150, 50] : [50, 150])
      assert.ok(applyAction(game, { type: 'next' }, start + 20_000))
    }
    assert.equal(game.phase, 'finished')
    assert.deepEqual(game.scores, [2_000, 2_000])
    assert.equal(applyAction(game, { type: 'next' }), false)
    assert.equal(applyAction(game, { type: 'ready' }), false)
  })
}

test('only the artist receives the choices and the secret until the turn ends', () => {
  const game = createGame(['Jo', 'Kai'], 'easy', 1)
  for (const artist of [0, 1] as const) {
    const viewers = [artist === 0 ? 1 : 0, 'tv'] as const
    applyAction(game, { type: 'ready' })
    const privateView = publicGame(game, artist)
    assert.equal('deck' in privateView, false)
    assert.deepEqual(privateView.choices, game.choices)
    privateView.choices.pop()
    assert.equal(game.choices.length, 3)
    for (const viewer of viewers) {
      assert.deepEqual(publicGame(game, viewer).choices, [])
    }
    applyAction(game, { type: 'pick', index: 0 }, start)
    assert.equal(publicGame(game, artist).word, game.word)
    for (const viewer of viewers) {
      const snapshot = publicGame(game, viewer)
      assert.equal('deck' in snapshot, false)
      assert.deepEqual(snapshot.choices, [])
      assert.equal(snapshot.word, '')
    }
    applyAction(game, { type: 'timeout' }, start + 60_000)
    for (const viewer of viewers) {
      assert.equal(publicGame(game, viewer).word, game.word)
    }
    applyAction(game, { type: 'next' })
  }
})

test('mistakes do not stop the clock and a normalized correct answer scores once', () => {
  const game = createGame(['Jo', 'Kai'], 'medium')
  game.deck = ['windmill', 'hot air balloon', 'octopus']
  beginDrawing(game)
  const original = structuredClone(game)
  assert.equal(applyAction(game, { type: 'guess', text: 'balloon' }, start + 20_000), false)
  assert.equal(applyAction(game, { type: 'timeout' }, start + 59_999), false)
  assert.deepEqual(game, original)
  const guess = { type: 'guess', text: '  A HOT-air  Balloon! ' } as const
  assert.ok(applyAction(game, guess, start + 20_001))
  assert.equal(game.phase, 'result')
  assert.equal(game.correct, true)
  assert.equal(game.deadline, 0)
  assert.equal(applyAction(game, guess, start + 20_100), false)
  assert.equal(applyAction(game, { type: 'timeout' }, start + 65_000), false)
  assert.deepEqual(game.scores, [50, 140])
})

test('the deadline wins a race against a correct guess or manual confirmation', () => {
  for (const type of ['solved', 'timeout', 'guess'] as const) {
    const game = createGame(['Jo', 'Kai'], 'hard')
    beginDrawing(game)
    assert.ok(applyAction(game, { type, text: game.word }, game.deadline))
    assert.equal(game.phase, 'result')
    assert.equal(game.correct, false)
    assert.deepEqual(game.scores, [0, 0])
    assert.deepEqual(game.earned, [0, 0])
  }
})

test('invalid and duplicate actions cannot redraw choices or restart a turn', () => {
  const game = createGame(['Jo', 'Kai'], 'easy')
  assert.equal(applyAction(game, { type: 'pick', index: 0 }, start), false)
  assert.ok(applyAction(game, { type: 'ready' }, start))
  const original = structuredClone(game)
  assert.equal(applyAction(game, { type: 'ready' }, start), false)
  for (const index of [-1, 0.5, 3, NaN]) {
    assert.equal(applyAction(game, { type: 'pick', index }, start), false)
  }
  assert.deepEqual(game, original)
  assert.ok(applyAction(game, { type: 'pick', index: 0 }, start))
  assert.equal(applyAction(game, { type: 'pick', index: 1 }, start + 30_000), false)
  assert.equal(game.deadline, start + 60_000)
})
