import assert from 'node:assert/strict'
import { once, on } from 'node:events'
import test, { type TestContext } from 'node:test'
import { WebSocket } from 'ws'
import { createServer } from '../server/index.ts'
import { applyAction, createGame, TURN_SECONDS } from '../src/game.ts'
import type { Join, Request, Response, Stroke } from '../src/protocol.ts'

const options = { type: 'create', name: 'Ada', rounds: 1, difficulty: 'medium' } as const
const line: Stroke = { color: '#ff0099', width: 8, points: [5, 9] }

async function setup(t: TestContext) {
  const server = createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert(address && typeof address !== 'string')
  const sockets = new Set<WebSocket>()
  t.after(() => {
    for (const socket of sockets) socket.terminate()
    server.close()
  })
  const hostname = `127.0.0.1:${address.port}`
  return async (request: Join, origin = `http://${hostname}`, headers: Record<string, string> = {}) => {
    const socket = new WebSocket(`ws://${hostname}/play`, { origin, headers })
    sockets.add(socket)
    await once(socket, 'open')
    const messages = on(socket, 'message', { signal: AbortSignal.timeout(5000) })
    function send(packet: Request) {
      socket.send(JSON.stringify(packet))
    }
    async function receive<T extends Response['type']>(type: T) {
      while (true) {
        const received = await messages.next()
        assert(!received.done)
        const msg = JSON.parse(received.value[0].toString()) as Response
        if (msg.type === 'presence' && type !== 'presence') continue
        assert.equal(msg.type, type, JSON.stringify(msg))
        return msg as Extract<Response, { type: T }>
      }
    }
    send(request)
    return { socket, send, receive, state: async () => (await receive('state')).game! }
  }
}

test('only same-host or trusted forwarded browser origins may open a socket', async (t) => {
  const connect = await setup(t)
  await assert.rejects(connect(options, 'https://outside.example'), /401/)
  const cloud = await connect(options, 'https://preview.example', { 'x-forwarded-host': 'preview.example' })
  assert.equal((await cloud.receive('welcome')).role, 0)
})

test('direct play keeps prompts private, restores drawings and rotates players', async (t) => {
  const connect = await setup(t)
  const host = await connect(options)
  const { code, token, role } = await host.receive('welcome')
  assert.match(code, /^[A-Z2-9]{5}$/)
  assert.equal(role, 0)
  assert.equal(await host.state(), null)

  const invalid = await connect({ type: 'join', code, name: ' ADA ' })
  assert.equal((await invalid.receive('error')).fatal, true)
  const guest = await connect({ type: 'join', code, name: 'Lin' })
  const guestToken = (await guest.receive('welcome')).token
  assert.notEqual(guestToken, token)
  assert.deepEqual((await guest.state()).names, ['Ada', 'Lin'])
  assert.equal((await host.state()).phase, 'handoff')
  const tv = await connect({ type: 'watch', code })
  assert.equal((await tv.receive('welcome')).token, '')
  assert.equal((await tv.state()).phase, 'handoff')
  assert.equal((await tv.receive('presence')).viewers, 1)

  guest.send({ type: 'action', action: { type: 'ready' } })
  assert.equal((await guest.receive('error')).fatal, false)
  host.send({ type: 'action', action: { type: 'ready' } })
  const choice = await host.state()
  assert.equal(choice.choices.length, 3)
  for (const observer of [guest, tv]) {
    const game = await observer.state()
    assert.equal(game.deck, undefined)
    assert.deepEqual(game.choices, [])
  }
  host.send({ type: 'action', action: { type: 'pick', index: 1 } })
  assert.equal((await host.state()).word, choice.choices[1])
  assert.equal((await guest.state()).word, '')
  assert.equal((await tv.state()).word, '')

  const ink = { type: 'stroke', stroke: line } as const
  tv.send({ type: 'ink', ink })
  assert.equal((await tv.receive('error')).fatal, false)
  guest.send({ type: 'ink', ink })
  assert.equal((await guest.receive('error')).fatal, false)
  host.send({ type: 'ink', ink: { type: 'stroke', stroke: { ...line, points: [1, 900] } } })
  assert.equal((await host.receive('error')).fatal, false)
  host.send({ type: 'ink', ink })
  assert.deepEqual((await guest.receive('ink')).ink, ink)
  assert.deepEqual((await tv.receive('ink')).ink, ink)
  guest.socket.close()
  assert.deepEqual((await tv.receive('presence')).players, [true, false])
  host.send({ type: 'ink', ink: { type: 'extend', points: [10, 15] } })
  await tv.receive('ink')
  const resumed = await connect({ type: 'resume', code, token: guestToken })
  assert.equal((await resumed.receive('welcome')).role, 1)
  const snapshot = await resumed.receive('state')
  assert.equal(snapshot.game?.word, '')
  assert.deepEqual(snapshot.strokes, [{ ...line, points: [5, 9, 10, 15] }])
  resumed.send({ type: 'action', action: { type: 'guess', text: 'Wrong!' } })
  assert.equal((await resumed.receive('miss')).text, 'Wrong!')
  assert.equal((await host.receive('miss')).text, 'Wrong!')

  resumed.send({ type: 'action', action: { type: 'guess', text: choice.choices[1] } })
  for (const observer of [host, resumed, tv]) {
    const game = await observer.state()
    assert.equal(game.correct, true)
    assert.equal(game.word, choice.choices[1])
    assert.equal(game.scores[0], 50)
    assert(game.scores[1] > 100)
  }
  resumed.send({ type: 'action', action: { type: 'next' } })
  assert.equal((await host.state()).turn, 1)
  assert.deepEqual((await resumed.receive('state')).strokes, [])
  resumed.send({ type: 'action', action: { type: 'ready' } })
  assert.deepEqual((await host.state()).choices, [])
  assert.equal((await resumed.state()).choices.length, 3)
  resumed.send({ type: 'action', action: { type: 'pick', index: 0 } })
  await host.state()
  await resumed.state()
  resumed.send({ type: 'action', action: { type: 'solved' } })
  assert.equal((await host.state()).phase, 'result')
  host.send({ type: 'action', action: { type: 'next' } })
  assert.equal((await host.state()).phase, 'finished')
  host.send({ type: 'replay' })
  assert.deepEqual((await host.state()).scores, [0, 0])
})

test('the server ends an unanswered turn without a client timeout request', async (t) => {
  const connect = await setup(t)
  const host = await connect(options)
  const { code } = await host.receive('welcome')
  await host.state()
  const guest = await connect({ type: 'join', code, name: 'Lin' })
  await guest.receive('welcome')
  await host.state()
  host.send({ type: 'action', action: { type: 'ready' } })
  await host.state()
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.now() })
  host.send({ type: 'action', action: { type: 'pick', index: 0 } })
  assert.equal((await host.state()).phase, 'drawing')
  t.mock.timers.tick(TURN_SECONDS * 1000)
  const game = await host.state()
  assert.equal(game.phase, 'result')
  assert.equal(game.correct, false)
  assert.deepEqual(game.earned, [0, 0])
})

test('the shared phone sends filtered snapshots and live updates to its TV', async (t) => {
  const connect = await setup(t)
  const phone = await connect({ type: 'mirror' })
  const { code } = await phone.receive('welcome')
  const tv = await connect({ type: 'watch', code })
  await tv.receive('welcome')
  assert.equal(await tv.state(), null)
  const game = createGame(['Ada', 'Lin'], 'easy')
  applyAction(game, { type: 'ready' })
  applyAction(game, { type: 'pick', index: 0 }, 100)
  phone.send({ type: 'publish', game, strokes: [line], now: 100 })
  const state = await tv.receive('state')
  assert.equal(state.game?.word, '')
  assert.equal(state.game?.deck, undefined)
  assert.deepEqual(state.strokes, [line])
  assert(state.game && state.game.deadline - state.now > 59_000)
  phone.send({ type: 'ink', ink: { type: 'undo' } })
  assert.deepEqual((await tv.receive('ink')).ink, { type: 'undo' })
  phone.send({ type: 'leave' })
  assert.equal((await tv.receive('error')).fatal, true)
  const expired = await connect({ type: 'watch', code })
  assert.equal((await expired.receive('error')).fatal, true)
})

test('only the matching seat token can resume a room, until two hours of inactivity', async (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: Date.now() })
  const connect = await setup(t)
  const host = await connect(options)
  const { code, token } = await host.receive('welcome')
  await host.state()
  const invalid = await connect({ type: 'resume', code, token: 'wrong-token' })
  assert.equal((await invalid.receive('error')).fatal, true)
  const replacement = await connect({ type: 'resume', code, token })
  assert.equal((await replacement.receive('welcome')).role, 0)
  assert.equal((await host.receive('error')).fatal, true)
  replacement.socket.close()
  await once(replacement.socket, 'close')
  t.mock.timers.tick(2 * 60 * 60 * 1000 + 30_000)
  const resumed = await connect({ type: 'resume', code, token })
  assert.equal((await resumed.receive('error')).fatal, true)
})
