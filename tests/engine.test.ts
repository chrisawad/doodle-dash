import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyAction,
  createFunGame,
  createGame,
  createRematch,
  dropPlayer,
  isFunDisplay,
  MAX_PLAYERS,
  publicGame,
  queuePlayer,
  validateName,
  validateNames,
  validateOptions,
  type Difficulty,
  type Game,
} from '../src/game.ts'
import { words } from '../src/words.ts'
import { pictureFor } from '../src/pictures/index.ts'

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

test('custom scored turns allow extra time without extending the first-minute bonus', () => {
  const names = ['Jo', 'Kai']
  for (const seconds of [0, -1, 1.5, 3601, NaN, Infinity]) {
    assert.ok(validateOptions('easy', 1, seconds))
    assert.throws(() => createGame(names, 'easy', 1, seconds), RangeError)
  }
  const game = createGame(names, 'easy', 1, 150)
  assert.ok(applyAction(game, { type: 'ready' }, start - 10_000))
  assert.equal(game.deadline, 0)
  assert.ok(applyAction(game, { type: 'pick', index: 1 }, start))
  assert.equal(game.deadline, start + 150_000)
  assert.equal(publicGame(game, 'tv').turnSeconds, 150)
  assert.ok(applyAction(game, { type: 'solved' }, start + 10_001))
  assert.deepEqual(game.earned, [50, 150])
  assert.ok(applyAction(game, { type: 'next' }, start + 20_000))
  assert.ok(applyAction(game, { type: 'ready' }, start + 21_000))
  assert.ok(applyAction(game, { type: 'pick', index: 0 }, start + 30_000))
  assert.equal(game.deadline, start + 180_000)
  assert.equal(applyAction(game, { type: 'timeout' }, start + 179_999), false)
  assert.ok(applyAction(game, { type: 'solved' }, start + 180_000))
  assert.deepEqual(game.earned, [0, 0])
  assert.deepEqual(game.scores, [50, 150])
  for (const [seconds, elapsed, points] of [
    [30, 10, 120], [60, 10, 150], [150, 0, 160], [150, 59, 101], [150, 60, 100], [150, 149, 100],
  ]) {
    const match = createGame(names, 'easy', 1, seconds)
    applyAction(match, { type: 'ready' }, start)
    applyAction(match, { type: 'pick', index: 0 }, start)
    assert.ok(applyAction(match, { type: 'guess', text: match.word }, start + elapsed * 1000, 1))
    assert.deepEqual(match.scores, [50, points])
  }
})

test('Just for fun keeps dealing private prompts across three full decks without seats or scores', () => {
  const game = createFunGame('easy')
  assert.equal(game.fun, true)
  assert.equal(game.rounds, 0)
  assert.equal(game.turnSeconds, undefined)
  assert.equal(applyAction(game, { type: 'ready' }, start, 0), false)
  // Three choices per turn exhaust the deck three times, including partial hands.
  for (let turn = 0; turn <= words.easy.length; turn++) {
    assert.equal(game.turn, turn)
    assert.equal(game.phase, 'handoff')
    assert.equal(game.word, '')
    assert.equal(game.revealed, undefined)
    assert.ok(applyAction(game, { type: 'ready' }, start))
    assert.equal(new Set(game.choices).size, 3)
    for (const choice of game.choices) assert.ok(words.easy.includes(choice))
    const choosing = publicGame(game, 'tv')
    assert.ok(isFunDisplay(choosing))
    assert.deepEqual(choosing.choices, [])
    assert.equal('deck' in choosing, false)
    const word = game.choices[1]
    assert.ok(applyAction(game, { type: 'pick', index: 1 }, start))
    assert.equal(game.deadline, 0)
    assert.equal(game.word, word)
    assert.equal(publicGame(game, 'tv').word, '')
    assert.equal(publicGame(game, 0).word, '')
    assert.equal(applyAction(game, { type: 'timeout' }, start + 86_400_000), false)
    assert.equal(game.phase, 'drawing')
    const solved = turn % 2 === 1
    assert.ok(applyAction(game, { type: solved ? 'solved' : 'reveal' }, start + 86_400_001))
    assert.equal(game.phase, 'result')
    assert.equal(game.correct, solved)
    assert.equal(game.revealed, solved ? undefined : true)
    assert.equal(publicGame(game, 'tv').word, word)
    assert.deepEqual(game.names, [])
    assert.deepEqual(game.scores, [])
    assert.deepEqual(game.earned, [])
    assert.ok(applyAction(game, { type: 'next' }))
  }
  assert.equal(game.phase, 'handoff')
})

test('Just for fun accepts whole seconds from one to 3600 and starts each timer on word selection', () => {
  for (const seconds of [0, -1, 1.5, 3601, NaN, Infinity]) {
    assert.throws(() => createFunGame('easy', seconds), RangeError)
  }
  for (const seconds of [1, 150, 3600]) {
    const game = createFunGame('easy', seconds)
    for (const type of ['solved', 'reveal'] as const) {
      assert.equal(game.turnSeconds, seconds)
      assert.ok(applyAction(game, { type: 'ready' }, start - 20_000))
      assert.equal(game.deadline, 0)
      assert.ok(applyAction(game, { type: 'pick', index: 0 }, start))
      assert.equal(game.deadline, start + seconds * 1000)
      const tv = publicGame(game, 'tv')
      assert.ok(isFunDisplay(tv))
      assert.equal(tv.deadline, game.deadline)
      assert.equal(tv.word, '')
      assert.equal(applyAction(game, { type: 'timeout' }, game.deadline - 1), false)
      assert.ok(applyAction(game, { type }, game.deadline - 1))
      assert.equal(game.correct, type === 'solved')
      assert.equal(game.revealed, type === 'reveal' ? true : undefined)
      assert.equal(game.deadline, 0)
      assert.deepEqual(game.scores, [])
      assert.ok(applyAction(game, { type: 'next' }))
    }
  }
})

test('Just for fun expires at the deadline even when a player taps solve or reveal at that instant', () => {
  for (const type of ['timeout', 'solved', 'reveal'] as const) {
    const game = createFunGame('easy', 150)
    assert.ok(applyAction(game, { type: 'ready' }, start))
    assert.ok(applyAction(game, { type: 'pick', index: 0 }, start))
    assert.ok(applyAction(game, { type }, start + 150_000))
    assert.equal(game.phase, 'result')
    assert.equal(game.deadline, 0)
    assert.equal(game.correct, false)
    assert.equal(game.revealed, undefined)
    assert.equal(publicGame(game, 'tv').word, game.word)
    assert.deepEqual(game.earned, [])
    assert.equal(applyAction(game, { type: 'solved' }, start + 150_001), false)
    assert.ok(applyAction(game, { type: 'next' }))
    assert.equal(game.phase, 'handoff')
  }
})

test('each difficulty has 1,792 prompts and no two guesses differ only by spacing or punctuation', () => {
  for (const pack of Object.values(words)) assert.equal(pack.length, 1_792)
  const answers = Object.values(words).flat().map(word =>
    word.toLowerCase().replace(/^(?:a|an|the) /, '').replace(/[^a-z0-9]/g, ''),
  )
  assert.ok(answers.every(answer => answer.length > 0))
  assert.equal(new Set(answers).size, 5_376)
  const pictures = Object.values(words).flat().map(pictureFor)
  assert.ok(pictures.every(Boolean))
  assert.equal(new Set(pictures).size, answers.length)
})

for (const difficulty of ['easy', 'medium', 'hard'] as const) {
  test(difficulty + ' offers every prompt before recycling a partial hand in Just for fun', () => {
    const game = createFunGame(difficulty)
    const pack = words[difficulty]
    const offered = new Set<string>()
    const hands = Math.ceil(pack.length / 3)
    for (let turn = 0; turn < hands; turn++) {
      assert.ok(applyAction(game, { type: 'ready' }, start))
      assert.equal(new Set(game.choices).size, 3)
      // The last hand combines the final unused prompt with two from a new shuffle.
      for (const choice of game.choices) offered.add(choice)
      assert.equal(offered.size, Math.min(3 * (turn + 1), pack.length))
      assert.ok(applyAction(game, { type: 'pick', index: 0 }, start))
      assert.ok(applyAction(game, { type: 'reveal' }, start))
      assert.ok(applyAction(game, { type: 'next' }, start))
    }
    assert.deepEqual(offered, new Set(pack))
  })

  test(difficulty + ' never repeats even unpicked words in the longest eight-player game', () => {
    const names = Array.from({ length: MAX_PLAYERS }, (_, i) => 'Player ' + i)
    const game = createGame(names, difficulty, 10)
    const offered = new Set<string>()
    for (let turn = 0; turn < MAX_PLAYERS * 10; turn++) {
      assert.ok(applyAction(game, { type: 'ready' }, start))
      for (const option of game.choices) offered.add(option)
      assert.ok(applyAction(game, { type: 'pick', index: turn % 3 }, start))
      assert.ok(applyAction(game, { type: 'solved' }, start, turn % MAX_PLAYERS))
      assert.ok(applyAction(game, { type: 'next' }, start))
    }
    assert.equal(offered.size, 240)
    assert.equal(game.phase, 'finished')
  })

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

test('late arrivals wait until a fresh game and never see prompts or score in the current one', () => {
  const game = createGame(['Ari', 'Sol'], 'medium', 1)
  beginDrawing(game)
  const before = structuredClone(game)
  queuePlayer(game, '  Dee  ')
  queuePlayer(game, 'Bo')
  assert.deepEqual(game, { ...before, queue: ['Dee', 'Bo'] })
  for (const name of ['sol', ' dEE ', ' ']) assert.throws(() => queuePlayer(game, name), RangeError)
  for (const seat of [2, 3, 'tv'] as const) {
    const view = publicGame(game, seat)
    assert.equal(view.word, '')
    assert.deepEqual(view.queue, ['Dee', 'Bo'])
    view.queue?.pop()
  }
  assert.deepEqual(game.queue, ['Dee', 'Bo'])
  assert.equal(applyAction(game, { type: 'guess', text: game.word }, start, 2), false)
  dropPlayer(game, 2)
  assert.deepEqual(game, { ...before, queue: ['Bo'] })
  for (let i = 0; i < 2; i++) {
    if (i) beginDrawing(game)
    assert.ok(applyAction(game, { type: 'solved' }, start))
    assert.ok(applyAction(game, { type: 'next' }))
  }
  assert.equal(game.phase, 'finished')
  assert.deepEqual(game.scores, [210, 210])
  const next = createRematch(game)!
  assert.deepEqual(next.names, ['Ari', 'Sol', 'Bo'])
  assert.deepEqual(next.scores, [0, 0, 0])
  assert.equal(next.turn, 0)
})

test('changing rematch rules requires final scores and a complete set of valid options', () => {
  const game = createGame(['Ari', 'Sol'], 'easy', 1)
  const settings = { difficulty: 'hard', rounds: 4, turnSeconds: 145 } as const
  queuePlayer(game, 'Bo')
  assert.equal(createRematch(game, settings), null)
  assert.equal(createRematch(game)?.difficulty, 'easy')
  for (let i = 0; i < 2; i++) {
    beginDrawing(game)
    assert.ok(applyAction(game, { type: 'solved' }, start))
    assert.ok(applyAction(game, { type: 'next' }))
  }
  const final = structuredClone(game)
  for (const invalid of [
    { difficulty: 'unknown' }, { rounds: 11 }, { rounds: undefined },
    { turnSeconds: 0 }, { turnSeconds: undefined }, { turnSeconds: 3601 },
  ]) {
    assert.equal(createRematch(game, { ...settings, ...invalid } as typeof settings), null)
  }
  const next = createRematch(game, settings)!
  assert.deepEqual(game, final)
  assert.deepEqual(next.names, ['Ari', 'Sol', 'Bo'])
  assert.deepEqual(next.scores, [0, 0, 0])
  assert.deepEqual(next.earned, [0, 0, 0])
  assert.equal(next.queue, undefined)
  assert.equal(next.rounds, 4)
  assert.equal(next.turn, 0)
  assert.ok(applyAction(next, { type: 'ready' }))
  assert.ok(next.choices.every((word) => words.hard.includes(word)))
  assert.ok(applyAction(next, { type: 'pick', index: 0 }, start))
  assert.equal(next.deadline, start + 145_000)
})

test('typed and spoken guesses credit only the artist and the correct active player', () => {
  const game = createGame(['A', 'B', 'C', 'D'], 'hard')
  assert.equal(applyAction(game, { type: 'ready' }, start, 2), false)
  beginDrawing(game)
  const before = structuredClone(game)
  for (const seat of [-1, 0, 0.5, 4, NaN]) {
    assert.equal(applyAction(game, { type: 'guess', text: game.word }, start, seat), false)
    assert.equal(applyAction(game, { type: 'solved', guesser: seat }, start, 0), false)
  }
  assert.equal(applyAction(game, { type: 'solved', guesser: 2 }, start, 2), false)
  assert.deepEqual(game, before)
  assert.ok(applyAction(game, { type: 'guess', text: game.word }, start + 5000, 3))
  assert.deepEqual(game.earned, [50, 0, 0, 155])
  assert.ok(applyAction(game, { type: 'next' }))
  beginDrawing(game)
  assert.ok(applyAction(game, { type: 'solved', guesser: 0 }, start + 12_000, 1))
  assert.deepEqual(game.earned, [148, 50, 0, 0])
  assert.deepEqual(game.scores, [198, 50, 0, 155])
})

test('full groups rotate through ten rounds with three distinct private choices on every turn', () => {
  const names = Array.from({ length: MAX_PLAYERS }, (_, i) => 'Player ' + i)
  const game = createGame(names, 'easy', 10)
  assert.throws(() => queuePlayer(game, 'extra'), RangeError)
  assert.throws(() => createGame([...names, 'extra'], 'easy'), RangeError)
  for (let turn = 0; turn < MAX_PLAYERS * 10; turn++) {
    const artist = turn % MAX_PLAYERS
    assert.equal(game.turn, turn)
    assert.ok(applyAction(game, { type: 'ready' }))
    assert.equal(new Set(publicGame(game, artist).choices).size, 3)
    assert.deepEqual(publicGame(game, (artist + 1) % MAX_PLAYERS).choices, [])
    assert.equal(applyAction(game, { type: 'pick', index: 0 }, start, (artist + 1) % MAX_PLAYERS), false)
    assert.ok(applyAction(game, { type: 'pick', index: 0 }, start))
    assert.equal(publicGame(game, artist).word, game.word)
    assert.equal(publicGame(game, 'tv').word, '')
    assert.ok(applyAction(game, { type: 'solved' }, start, artist))
    assert.ok(applyAction(game, { type: 'next' }))
  }
  assert.equal(game.phase, 'finished')
  assert.deepEqual(
    game.scores,
    names.map(() => 2100),
  )
})

test('departing guessers keep the round, artist, secret and clock intact', () => {
  const game = createGame(['A', 'B', 'C', 'D'], 'easy')
  game.turn = 6
  game.scores = [50, 100, 150, 200]
  beginDrawing(game)
  queuePlayer(game, 'E')
  const word = game.word
  dropPlayer(game, 1)
  assert.equal(game.turn, 4)
  dropPlayer(game, 2)
  assert.equal(game.turn, 3)
  assert.deepEqual(game.names, ['A', 'C'])
  assert.deepEqual(game.scores, [50, 150])
  assert.deepEqual(game.queue, ['E'])
  assert.equal(game.deadline, start + 60_000)
  assert.equal(publicGame(game, 1).word, word)
  assert.equal(publicGame(game, 0).word, '')
  assert.ok(applyAction(game, { type: 'guess', text: word }, start, 0))
  assert.deepEqual(game.scores, [210, 200])
})

test('a departing artist leaves a clean handoff or finishes the last round', () => {
  for (const turn of [1, 2, 5]) {
    const game = createGame(['A', 'B', 'C'], 'easy', 2)
    game.turn = turn
    beginDrawing(game)
    dropPlayer(game, turn % 3)
    assert.equal(game.turn, turn === 5 ? 3 : turn)
    assert.equal(game.phase, turn === 5 ? 'finished' : 'handoff')
    assert.equal(game.word, '')
    assert.deepEqual(game.choices, [])
    assert.equal(game.deadline, 0)
    assert.deepEqual(game.earned, [0, 0])
    if (turn !== 5) {
      assert.ok(applyAction(game, { type: 'ready' }))
      assert.equal(publicGame(game, game.turn % 2).choices.length, 3)
    }
  }
})
