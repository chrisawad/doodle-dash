import assert from 'node:assert/strict'
import test from 'node:test'
import { applyAction, createFunGame, createGame, publicGame } from '../src/game.ts'
import { createReplay, hasReplay, REPLAY_SPEEDS, replaySpeed } from '../src/replay.ts'

const line = { color: '#202031', width: 14, points: [0, 20, 0, 20, 980, 20] }
const dot = { color: '#f13846', width: 32, points: [24, 20] }
const eraser = { ...line, color: '#ffffff' }

test('supported speeds scale the drawing but keep the pause fixed', () => {
  const strokes = [line]
  for (const speed of REPLAY_SPEEDS) {
    const replay = createReplay(strokes, 60_000, speed)
    assert.equal(replay.duration, 60_000 / speed)
    assert.equal(replay.cycle, replay.duration + 1200)
    assert.equal(replay.frame(replay.duration), strokes)
    assert.deepEqual(replay.frame(replay.cycle), replay.frame(0))
  }
  for (const value of [null, undefined, 0, '4', 3, -2, Infinity, NaN]) assert.equal(replaySpeed(value), 8)
  assert.equal(createReplay(strokes).duration, 3000)
})

test('a minute of drawing takes 7.5 seconds by default, even if time expires in the background', () => {
  const game = createGame(['A', 'B'], 'easy')
  applyAction(game, { type: 'ready' }, 10)
  applyAction(game, { type: 'pick', index: 0 }, 1000)
  applyAction(game, { type: 'timeout' }, 85_000)
  assert.equal(game.drawingMs, 60_000)
  assert.equal(hasReplay(game, [line]), false)
  applyAction(game, { type: 'next' }, 92_000)
  assert.equal(hasReplay(game, []), false)
  assert.equal(hasReplay(game, [eraser]), false)
  assert.equal(hasReplay(game, [line]), true)
  applyAction(game, { type: 'ready' })
  const tv = publicGame(game, 'tv')
  assert.equal(hasReplay(tv, [line]), true)
  assert.deepEqual(tv.choices, [])
  const strokes = [line]
  const { frame, duration } = createReplay(strokes, tv.drawingMs)
  assert.equal(duration, 7500)
  assert.deepEqual(frame(3750)[0].points, [0, 20, 0, 20, 490, 20])
  assert.equal(frame(7500), strokes)
  assert.equal(frame(8699), strokes)
  assert.deepEqual(frame(8700 + 3750), frame(3750))
  assert.deepEqual(line.points, [0, 20, 0, 20, 980, 20])
  applyAction(game, { type: 'pick', index: 0 })
  assert.equal(game.drawingMs, undefined)
  assert.equal(hasReplay(game, strokes), false)
})

test('early finishes and untimed turns use actual drawing time, preserving tap and eraser order', () => {
  for (const game of [createGame(['A', 'B'], 'easy', 1, 150), createFunGame('easy'), createFunGame('easy', 60)]) {
    applyAction(game, { type: 'ready' }, 1000)
    applyAction(game, { type: 'pick', index: 0 }, 5000)
    assert.equal(publicGame(game, 'tv').drawingStartedAt, undefined)
    applyAction(game, { type: 'solved' }, 25_000)
    applyAction(game, { type: 'next' }, 30_000)
    assert.equal(game.drawingMs, 20_000)
    const strokes = [line, dot, eraser]
    const { frame, duration } = createReplay(strokes, game.drawingMs, 4)
    assert.equal(duration, 5000)
    assert.equal(frame(1400).length, 1)
    assert.deepEqual(frame(2500), [line, dot])
    assert.equal(frame(3600)[2].color, '#ffffff')
    assert.equal(frame(5000), strokes)
    assert.deepEqual(createReplay([dot], 0).frame(0), [dot])
  }
})
