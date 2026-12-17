import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { chromium, type BrowserContext, type WebSocketRoute } from '@playwright/test'
import { build } from 'esbuild'
import type { Request, Response, Join } from '../src/protocol.ts'

const signals = new Map<string, WebSocketRoute>()
const channels = new Map<string, { socket: WebSocketRoute; pending: (Buffer | string)[] }>()

// Optional, only for managed browsers that forbid local WebRTC traffic. A
// paired in-memory transport exercises the same PeerJS protocol and framing.
async function simulateChannel(context: BrowserContext) {
  await context.routeWebSocket('wss://channel.invalid/**', (socket) => {
    const id = socket.url()
    const other = channels.get(id)
    if (!other) {
      const pending: (Buffer | string)[] = []
      channels.set(id, { socket, pending })
      socket.onMessage((data) => pending.push(data))
      socket.onClose(() => channels.delete(id))
      return
    }
    channels.delete(id)
    other.socket.onMessage((data) => socket.send(data))
    socket.onMessage((data) => other.socket.send(data))
    other.socket.onClose(() => socket.close())
    socket.onClose(() => other.socket.close())
    setTimeout(() => {
      for (const data of other.pending) socket.send(data)
    }, 25)
  })
  await context.addInitScript({
    content: `
    window.RTCPeerConnection = class extends EventTarget {
      createDataChannel() {
        this.id = crypto.randomUUID()
        this.channel = new WebSocket('wss://channel.invalid/' + this.id)
        return this.channel
      }
      async createOffer() { return {type: 'offer', sdp: this.id} }
      async createAnswer() { return {type: 'answer', sdp: this.id} }
      async setLocalDescription() {}
      async setRemoteDescription({type,sdp}) {
        if (type !== 'offer') return
        await Promise.resolve()
        this.id = sdp
        this.channel = new WebSocket('wss://channel.invalid/' + this.id)
        this.ondatachannel({channel: this.channel})
      }
      close() { this.channel?.close() }
    };`,
  })
}

// Replace the PeerServer rendezvous. These test peers share a machine, so skip STUN.
export async function peerRelay(context: BrowserContext, lobbyOpenDelay = 30) {
  if (process.env.SIMULATE_RTC === '1') await simulateChannel(context)
  else
    await context.addInitScript({
      content: `
    window.RTCPeerConnection = class extends RTCPeerConnection {
      constructor(config) {
        super({ ...config, iceServers: [] })
      }
    };`,
    })
  const owned = new Map<string, WebSocketRoute>()
  function release(id: string, socket: WebSocketRoute) {
    if (signals.get(id) === socket) signals.delete(id)
    if (owned.get(id) === socket) owned.delete(id)
  }
  context.once('close', () => {
    for (const [id, socket] of owned) release(id, socket)
  })
  await context.routeWebSocket(/^wss:\/\/0\.peerjs\.com(:443)?\//, (socket) => {
    const id = new URL(socket.url()).searchParams.get('id')!
    if (signals.has(id)) return socket.send(JSON.stringify({ type: 'ID-TAKEN' }))
    signals.set(id, socket)
    owned.set(id, socket)
    socket.onClose(() => release(id, socket))
    socket.onMessage((raw) => {
      const frame = JSON.parse(raw.toString())
      if (!frame.dst) return
      const destination = signals.get(frame.dst)
      if (destination) destination.send(JSON.stringify({ ...frame, src: id }))
      else socket.send(JSON.stringify({ type: 'EXPIRE', src: frame.dst }))
    })
    const delay = id.includes('-lobby-') && /-\d$/.test(id) ? lobbyOpenDelay : 30
    setTimeout(() => {
      if (owned.get(id) === socket) socket.send(JSON.stringify({ type: 'OPEN' }))
    }, delay)
  })
  return async () => {
    const dropped = [...owned]
    for (const [id, socket] of dropped) {
      release(id, socket)
      await socket.close()
    }
    return () => dropped.length > 0 && dropped.every(([id]) => owned.has(id))
  }
}

const executablePath =
  process.env.CHROMIUM_PATH ||
  (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : chromium.executablePath())

if (process.env.NODE_TEST_CONTEXT)
  test(
    'browser hosts filter prompts, relay WebRTC ink and allow a guest to rejoin',
    {
      skip: !existsSync(executablePath) && 'Install Chromium to test WebRTC',
      timeout: 30_000,
    },
    async (t) => {
      if (process.env.SIMULATE_RTC === '1') t.diagnostic('Testing PeerJS with simulated data channels')
      const browser = await chromium.launch({ executablePath })
      t.after(() => browser.close())
      const context = await browser.newContext()
      await peerRelay(context)
      const page = await context.newPage()
      await page.route('https://game.example/', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<title>Game</title>' }),
      )
      await page.goto('https://game.example/')
      const bundle = await build({
        entryPoints: ['src/peer.ts'],
        bundle: true,
        write: false,
        format: 'iife',
        globalName: 'Game',
      })
      // tsx annotates the local test functions passed to evaluate with __name.
      await page.addScriptTag({ content: 'window.__name = fn => fn;' + bundle.outputFiles[0].text })
      const result = await page.evaluate(async () => {
        const { openPeer } = (
          window as unknown as { Game: { openPeer: typeof import('../src/peer.ts').openPeer } }
        ).Game
        function open(request: Join) {
          const messages: Response[] = []
          const connection = openPeer(
            request,
            (message) => messages.push(message),
            () => messages.push({ type: 'error', fatal: true, message: 'Lost peer' }),
          )
          async function read<T extends Response['type']>(type: T) {
            const deadline = Date.now() + 5000
            while (Date.now() < deadline) {
              const msg = messages.shift()
              if (!msg) {
                await new Promise((resolve) => window.setTimeout(resolve, 10))
              } else if (msg.type === type) return msg as Extract<Response, { type: T }>
              else if (msg.type === 'error') throw new Error(msg.message)
              else if (msg.type !== 'presence') throw new Error('Unexpected message: ' + msg.type)
            }
            throw new Error('Timed out waiting for ' + type + ' of ' + request.type)
          }
          return { read, ...connection }
        }
        const host = open({ type: 'create', name: 'Adi', difficulty: 'easy', rounds: 1, turnSeconds: 130 })
        const { code, token: owner } = await host.read('welcome')
        await host.read('state')
        const guest = open({ type: 'join', code, name: 'Pat' })
        const { token } = await guest.read('welcome')
        await host.read('state')
        await guest.read('state')
        const tv = open({ type: 'watch', code })
        await tv.read('welcome')
        await tv.read('state')
        host.send({ type: 'action', action: { type: 'ready' } })
        const choice = (await host.read('state')).game!
        const guestChoice = (await guest.read('state')).game!
        const tvChoice = (await tv.read('state')).game!
        host.send({ type: 'action', action: { type: 'pick', index: 0 } })
        await host.read('state')
        const guestWord = (await guest.read('state')).game!.word
        const tvWord = (await tv.read('state')).game!.word
        const stroke = {
          type: 'ink',
          ink: { type: 'stroke', stroke: { color: '#44ff88', width: 10, points: [1, 3] } },
        } as Request
        guest.send(stroke)
        tv.send(stroke)
        host.send(stroke)
        const guestInk = (await guest.read('ink')).ink
        const tvInk = (await tv.read('ink')).ink
        // Stay above the PeerJS chunk size so reconnects exercise reassembly.
        host.send({ type: 'ink', ink: { type: 'extend', points: Array(6000).fill(321) } })
        await guest.read('ink')
        await tv.read('ink')
        guest.close()
        const returned = open({ type: 'resume', code, token })
        await returned.read('welcome')
        const resume = await returned.read('state')
        returned.send({ type: 'action', action: { type: 'guess', text: choice.choices[0] } })
        const result = (await host.read('state')).game!
        const tvAnswer = (await tv.read('state')).game!.word
        await returned.read('state')
        const snapshots = () => Promise.all([host, returned, tv].map((peer) => peer.read('state')))
        for (const action of [
          { type: 'next' }, { type: 'ready' }, { type: 'pick', index: 0 }, { type: 'solved' }, { type: 'next' },
        ] as const) {
          returned.send({ type: 'action', action })
          await snapshots()
        }
        const settings = { difficulty: 'hard', rounds: 3, turnSeconds: 100 } as const
        returned.send({ type: 'replay', settings })
        returned.refresh()
        const afterGuestRequest = (await returned.read('state')).game!
        host.send({ type: 'replay', settings })
        const rematch = await snapshots()
        returned.close()
        tv.close()
        host.close()
        const reopened = open({ type: 'resume', code, token: owner })
        await reopened.read('welcome')
        const hostState = (await reopened.read('state')).game!
        reopened.send({ type: 'leave' })
        return {
          choice,
          guestChoice,
          tvChoice,
          guestWord,
          tvWord,
          guestInk,
          tvInk,
          resume,
          result,
          tvAnswer,
          afterGuestRequest,
          rematch,
          hostState,
        }
      })
      assert.equal(result.choice.choices.length, 3)
      for (const game of [result.guestChoice, result.tvChoice, result.resume.game!]) {
        assert.equal(game.turnSeconds, 130)
        assert.equal(game.deck, undefined)
        assert.deepEqual(game.choices, [])
        assert.equal(game.word, '')
      }
      assert.equal(result.guestWord, '')
      assert(result.resume.game!.deadline - result.resume.now > 60_000)
      assert.equal(result.tvWord, '')
      assert.deepEqual(result.guestInk, result.tvInk)
      assert.equal(result.resume.strokes.length, 1)
      assert.equal(result.resume.strokes[0].points.length, 6002)
      assert.equal(result.result.correct, true)
      assert.equal(result.tvAnswer, result.choice.choices[0])
      assert.equal(result.afterGuestRequest.phase, 'finished')
      assert.deepEqual(result.rematch.map((state) => state.seat), [0, 1, undefined])
      for (const { game, strokes } of result.rematch) {
        assert.deepEqual(game, result.hostState)
        assert.deepEqual(game?.names, ['Adi', 'Pat'])
        assert.deepEqual(game?.scores, [0, 0])
        assert.equal(game?.phase, 'handoff')
        assert.equal(game?.difficulty, 'hard')
        assert.equal(game?.rounds, 3)
        assert.equal(game?.turnSeconds, 100)
        assert.deepEqual(strokes, [])
      }
    },
  )
