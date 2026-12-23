import { expect, test, type Page } from '@playwright/test'
import { createCanvas, loadImage } from '@napi-rs/canvas'
import { QRCodeSVG } from 'qrcode.react'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFile } from 'node:fs/promises'
import { build, transformWithEsbuild } from 'vite'
import { applyAction, createFunGame, createGame, publicGame } from '../src/game.ts'
import type { Request } from '../src/protocol.ts'
import { musicState, observeMusic } from './music.ts'

type Display = Extract<Request, { type: 'publish' | 'ink' }> & { qr?: string }
type Sender = Window & { DoodleCast: typeof import('../src/cast.ts') }
type Receiver = Window & {
  tones: OscillatorNode[]
  touchOptimized: boolean
  deliver(namespace: string, data: object, senderId?: string): void
  disconnect(senderId: string): void
  stopped: boolean
  replies: object[]
}

test.use({ hasTouch: true })

const origin = 'https://drawing.example/game/'
const ns = 'urn:x-cast:com.doodledash.display'

async function openReceiver(tv: Page) {
  for (const file of ['receiver.html', 'wordmark.svg', 'trophy.svg', 'ghost.svg']) {
    await tv.route(origin + file, (route) => route.fulfill({ path: 'public/' + file }))
  }
  await tv.route('**/receiver.js*', (route) => route.fulfill({ path: 'public/receiver.js' }))
  await tv.route('**/receiver-music.js*', async route => {
    const module = await transformWithEsbuild(await readFile('src/music.ts', 'utf8'), 'src/music.ts', {
      format: 'esm', target: 'es2018', minify: true,
    })
    await route.fulfill({ contentType: 'application/javascript', body: module.code })
  })
  // The TV may keep receiving messages even when its animation frames stall.
  await tv.addInitScript(() => {
    window.requestAnimationFrame = () => 1
    const receiver = window as unknown as Receiver
    receiver.tones = []
    window.AudioContext = class extends AudioContext {
      override createOscillator() {
        const tone = super.createOscillator()
        receiver.tones.push(tone)
        return tone
      }
    }
  })
  await tv.route(
    'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js',
    (route) =>
      route.fulfill({
        contentType: 'application/javascript',
        body: `
      window.replies = []
      const context = {
        addCustomMessageListener(namespace, listener) {
          window.deliver = (name, data, senderId = 'phone') => {
            if (namespace === name) listener({ senderId, data })
          }
        },
        sendCustomMessage(ns, senderId, data) { window.replies.push({ ns, senderId, data }) },
        addEventListener(_, listener) { window.disconnect = senderId => listener({ senderId }) },
        getSenders() { return [] },
        stop() { window.stopped = true },
        start(options) { window.touchOptimized = options.uiConfig?.touchScreenOptimizedApp },
      }
      window.cast = { framework: {
        CastReceiverContext: { getInstance: () => context },
        system: { EventType: { SENDER_DISCONNECTED: 'disconnect' }, MessageType: { JSON: 'JSON' } }
      }}
    `,
      }),
  )
  await tv.clock.install()
  await tv.goto(origin + 'receiver.html')
  expect(await tv.evaluate(() => (window as unknown as Receiver).touchOptimized)).toBe(true)
}

test('the TV accepts a win at 700 ms, drops a later cue and respects mute and disconnect during resume', async ({ page }) => {
  await openReceiver(page)
  await page.mouse.click(2, 2)
  const result = await page.evaluate(async ns => {
    const receiver = window as unknown as Receiver
    let now = 0
    let delay = 0
    let suspended = false
    Object.defineProperty(performance, 'now', { value: () => now })
    // Keep real oscillators but control exactly how long a suspended receiver
    // spends waking up. An intervening mute or disconnect invalidates the cue.
    window.AudioContext = class extends AudioContext {
      override get state(): AudioContextState { return suspended ? 'suspended' : 'running' }
      override async resume() {
        now += delay
        suspended = false
      }
    }
    const win = { type: 'sound', notes: [523, 659, 784, 880, 784, 1047], duration: 0.14 }
    const mute = () => receiver.deliver(ns, { type: 'sound', notes: [], duration: 0 })
    const play = async (ms: number, interrupt?: () => void) => {
      receiver.deliver(ns, { type: 'hello' })
      delay = ms
      suspended = true
      const start = receiver.tones.length
      receiver.deliver(ns, win)
      interrupt?.()
      await Promise.resolve()
      const tones = receiver.tones.slice(start).map(tone => tone.frequency.value)
      mute()
      return tones
    }
    return {
      delayed: await play(500),
      boundary: await play(700),
      stale: await play(701),
      muted: await play(500, mute),
      disconnected: await play(500, () => receiver.disconnect('phone')),
    }
  }, ns)
  const win = [523, 659, 784, 880, 784, 1047]
  expect(result).toEqual({ delayed: win, boundary: win, stale: [], muted: [], disconnected: [] })
})

test('the receiver loops music across TV updates and stops on mute, game end and disconnect', async ({ page }) => {
  await observeMusic(page)
  await openReceiver(page)
  await page.mouse.click(2, 2)
  const game = createGame(['Ava', 'June'], 'easy', 1)
  const send = (data: object, sender = 'phone') => page.evaluate(({ ns, data, sender }) => {
    ;(window as unknown as Receiver).deliver(ns, data, sender)
  }, { ns, data, sender })
  const active = async () => (await musicState(page)).map(track => track.active)
  const publish = (music?: boolean) => send({
    type: 'publish', music, game: publicGame(game, 'tv'), strokes: [], now: Date.now(),
  })
  await send({ type: 'publish', music: true, game: null, strokes: [] })
  await publish()
  await send({ type: 'music', enabled: true }, 'another-phone')
  expect(await active()).toEqual([])
  await publish(true)
  await expect.poll(active).toEqual([true])
  await send({ type: 'music', enabled: false }, 'another-phone')
  for (const action of ['ready', 'pick', 'solved', 'next'] as const) {
    expect(applyAction(game, action === 'pick' ? { type: action, index: 0 } : { type: action })).toBe(true)
    await publish(true)
  }
  expect(await active()).toEqual([true])
  await send({ type: 'music', enabled: false })
  await expect.poll(active).toEqual([false])
  await send({ type: 'music', enabled: true })
  await expect.poll(active).toEqual([false, true])
  await send({ type: 'sound', notes: [], duration: 0 })
  await expect.poll(active).toEqual([false, false])
  await publish(true)
  await expect.poll(active).toEqual([false, false, true])
  await send({ type: 'publish', music: true, game: null, strokes: [] })
  await expect.poll(active).toEqual([false, false, false])
  await publish(true)
  await expect.poll(active).toEqual([false, false, false, true])
  await page.evaluate(() => (window as unknown as Receiver).disconnect('phone'))
  await expect.poll(active).toEqual([false, false, false, false])
})

test('registered Cast receiver works from static files without a room or video service', async ({ page }) => {
  // Bundle just the production sender in memory with a test receiver ID. The
  // rest of the test suite can still use its production build without an ID.
  const bundle = await build({
    configFile: false,
    logLevel: 'silent',
    publicDir: false,
    define: { 'import.meta.env.VITE_CAST_APP_ID': JSON.stringify('ABCD1234') },
    build: { write: false, lib: { entry: 'src/cast.ts', name: 'DoodleCast', formats: ['iife'] } },
  })
  const output = Array.isArray(bundle) ? bundle[0] : bundle
  if (!('output' in output)) throw new Error('No Cast sender bundle.')
  const tv = await page.context().newPage()
  await openReceiver(tv)
  const status = (requestId: number) =>
    tv.evaluate(
      ({ ns, requestId }) => {
        const receiver = window as unknown as Receiver
        receiver.replies.length = 0
        receiver.deliver(ns, { type: 'getDisplayStatus', requestId }, 'another-phone')
        receiver.deliver(ns, { type: 'getDisplayStatus', requestId: 'bad' })
        receiver.deliver(ns, { type: 'getDisplayStatus', requestId })
        return receiver.replies
      },
      { ns, requestId },
    )
  expect(await status(1)).toEqual([])
  const messages: string[] = []
  let skipNextInk = false
  await page.exposeFunction('bridge', async (ns: string, data: object) => {
    messages.push(JSON.stringify(data))
    if (skipNextInk && (data as Display).type === 'ink') {
      skipNextInk = false
      return
    }
    return tv.evaluate(({ ns, data }) => {
      const receiver = window as unknown as Receiver
      const before = receiver.replies.length
      receiver.deliver(ns, data)
      return receiver.replies.slice(before)
    }, { ns, data })
  })
  await page.route(origin, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.route('https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
      const context = {
        setOptions(options) { this.options = options },
        addEventListener() {},
        async requestSession() {
          if (this.options.receiverApplicationId !== 'ABCD1234' ||
              this.options.autoJoinPolicy !== 'tab_and_origin_scoped') throw Error()
        },
        getCurrentSession() { return {
          getSessionId() { return 'test-session' },
          addMessageListener(ns, listener) { this.reply = listener },
          removeMessageListener() { this.reply = undefined },
          async sendMessage(ns, data) {
            for (const reply of await bridge(ns, data) || []) this.reply?.(ns, reply.data)
          }
        } },
        endCurrentSession() {}
      }
      window.cast = { framework: {
        CastContext: { getInstance: () => context },
        CastContextEventType: { SESSION_STATE_CHANGED: 'sessionstatechanged' }
      }}
      window.chrome ??= {}
      window.chrome.cast = {
        AutoJoinPolicy: { TAB_AND_ORIGIN_SCOPED: 'tab_and_origin_scoped', ORIGIN_SCOPED: 'origin_scoped' },
        media: {}
      }
      window.__onGCastApiAvailable(true)
    `,
    }),
  )
  await page.goto(origin)
  await page.addScriptTag({ content: output.output[0].code })
  await page.evaluate(async () => {
    if (!('PresentationRequest' in window)) Object.assign(window, { PresentationRequest: class {} })
    const sender = (window as unknown as Sender).DoodleCast
    await sender.loadCast()
    await sender.castScreen('')
  })

  const send = (message: Display) =>
    page.evaluate((data) => (window as unknown as Sender).DoodleCast.sendDisplay(data), message)
  // Unlock audio in ordinary Chromium and inspect actual Web Audio nodes.
  await tv.mouse.click(2, 2)
  const toneFrequencies = () => tv.evaluate(() =>
    (window as unknown as Receiver).tones.map((tone) => tone.frequency.value),
  )
  await tv.evaluate((ns) => {
    const receiver = window as unknown as Receiver
    receiver.deliver(ns, { type: 'sound', notes: [660], duration: 0.09 }, 'another-phone')
    receiver.deliver(ns, { type: 'sound', notes: [440], duration: 20 })
    receiver.deliver(ns, { type: 'sound', notes: ['private'], duration: 0.09 })
  }, ns)
  expect(await toneFrequencies()).toEqual([])
  await page.evaluate(() => (window as unknown as Sender).DoodleCast.sendCastSound([440, 660], 0.09))
  await expect.poll(toneFrequencies).toEqual([440, 660])
  const audioStatus = await tv.evaluate((ns) => {
    const receiver = window as unknown as Receiver
    receiver.deliver(ns, { type: 'getDisplayStatus', requestId: 10, includeAudio: true })
    return receiver.replies.at(-1)
  }, ns)
  expect(audioStatus).toMatchObject({ data: { audioRunning: true, scheduledNotes: 2 } })
  await page.evaluate(() => (window as unknown as Sender).DoodleCast.sendCastSound([], 0))
  expect(JSON.parse(messages.at(-1)!)).toEqual({ type: 'sound', notes: [], duration: 0 })
  const game = createGame(['Ada', 'Maya'], 'medium')
  applyAction(game, { type: 'ready' })
  // Even if a caller passes its private game, choices and deck must stay off the wire.
  await send({ type: 'publish', game, strokes: [] })
  await expect(tv.getByText('Ada is picking a word…')).toBeVisible()
  const choices = [...game.choices]
  applyAction(game, { type: 'pick', index: 0 })
  const stroke = { color: '#ff0000', width: 15, points: [400, 400] }
  const longStroke = { ...stroke, points: [...Array(18000).fill(400), 600, 400] }
  const board = tv.locator('#board')
  const red = [255, 0, 0]
  const white = [255, 255, 255]
  // Sample composited pixels, so invisible paths or an overlay fail the test.
  const pixel = async (x: number, y: number) => {
    const image = await loadImage(await board.screenshot())
    const ctx = createCanvas(image.width, image.height).getContext('2d')
    ctx.drawImage(image, 0, 0)
    const rgba = ctx.getImageData(Math.floor((x * image.width) / 1000), Math.floor((y * image.height) / 750), 1, 1)
    return Array.from(rgba.data.slice(0, 3))
  }
  await send({ type: 'publish', game, now: Date.now(), strokes: [] })
  await expect(tv.getByRole('timer')).toBeVisible()
  await send({ type: 'ink', ink: { type: 'stroke', stroke } })
  await expect(board.locator('circle')).toHaveCount(1)
  expect(await pixel(400, 400)).toEqual(red)
  await send({ type: 'ink', ink: { type: 'extend', points: [600, 400] } })
  await expect(board.locator('path')).toHaveCount(1)
  await expect(board.locator('circle')).toHaveCount(0)
  expect(await pixel(500, 400)).toEqual(red)
  expect(await status(2)).toEqual([
    {
      ns,
      senderId: 'phone',
      data: {
        type: 'displayStatus',
        requestId: 2,
        boardVisible: true,
        inkVisible: true,
        strokeCount: 1,
        timerVisible: true,
        answerVisible: false,
      },
    },
  ])
  await send({ type: 'ink', ink: { type: 'undo' } })
  await expect(board.locator('path')).toHaveCount(0)
  expect(await pixel(500, 400)).toEqual(white)
  expect(await status(3)).toMatchObject([{ data: { strokeCount: 0, inkVisible: false, answerVisible: false } }])
  // Lose the start of a stroke. Even after a burst of moves, the final
  // correction needs no prompt, score, clock or invitation information.
  skipNextInk = true
  const start = messages.length
  await page.evaluate((stroke) => {
    const { sendDisplay } = (window as unknown as Sender).DoodleCast
    sendDisplay({ type: 'ink', ink: { type: 'stroke', stroke } }, [stroke])
    let points = stroke.points
    for (const x of [460, 540, 600]) {
      const next = [x, 400]
      points = points.concat(next)
      sendDisplay({ type: 'ink', ink: { type: 'extend', points: next } }, [{ ...stroke, points }])
      if (next.length !== 2) throw new Error('Cast altered a phone update')
    }
  }, stroke)
  await expect(board.locator('path')).toHaveCount(1)
  expect(await pixel(500, 400)).toEqual(red)
  expect(messages.slice(start).map((message) => JSON.parse(message))).toEqual([
    { type: 'ink', ink: { type: 'stroke', stroke } },
    { type: 'ink', ink: { type: 'extend', points: [460, 400, 540, 400, 600, 400] } },
    { type: 'board', strokes: [{ ...stroke, points: [400, 400, 460, 400, 540, 400, 600, 400] }] },
  ])
  expect(messages.join('')).not.toContain('"deck"')
  for (const choice of choices) expect(messages.join('')).not.toContain('"' + choice + '"')

  applyAction(game, { type: 'solved' })
  await send({ type: 'publish', game, strokes: [longStroke] })
  await expect(tv.locator('#answer')).toHaveText(game.word)
  const banner = tv.locator('#round-winner')
  await expect(banner).toBeVisible()
  await expect(tv.locator('#guesser')).toHaveText('Maya guessed it!')
  await expect(tv.locator('#bonus')).toHaveText('+' + game.earned[1] + ' pts')
  await expect(tv.locator('.guesser dt')).toHaveText('Maya')
  expect(await pixel(500, 400)).toEqual(red)
  expect(await status(4)).toMatchObject([{ data: { timerVisible: false, answerVisible: true } }])
  expect(messages.filter((packet) => packet.includes('"type":"part"')).length).toBeGreaterThan(1)
  expect(messages.every((packet) => Buffer.byteLength(packet) < 65536)).toBe(true)

  // A large QR snapshot may be the very first frame after a sender resumes.
  // The receiver must bind the reassembled message to the original sender.
  const disconnect = () => tv.evaluate(() => (window as unknown as Receiver).disconnect('phone'))
  await disconnect()
  await expect(banner).toBeHidden()
  await expect(tv.locator('#guesser')).toBeEmpty()
  await expect(board).toBeHidden()
  await expect(board.locator('path, circle')).toHaveCount(0)
  const qrCanvas = createCanvas(384, 384)
  const value = origin + '?join=ABCDE&invite=1'
  const svg = createElement(QRCodeSVG, { value, size: 384, marginSize: 4 })
  qrCanvas.getContext('2d').drawImage(await loadImage(Buffer.from(renderToStaticMarkup(svg))), 0, 0)
  const qr = qrCanvas.toDataURL()
  const waiting = { type: 'publish', invite: 'ABCDE', qr, game: null, strokes: [] }
  const deliver = (data: object, senderId = 'phone') =>
    tv.evaluate(
      ({ ns, data, senderId }) => (window as unknown as Receiver).deliver(ns, data, senderId),
      { ns, data, senderId },
    )
  const frame = JSON.stringify(waiting)
  const split = Math.floor(frame.length / 2)
  await deliver({ type: 'part', data: frame.slice(0, split), start: true, end: false })
  const tail = { type: 'part', data: frame.slice(split), start: false, end: true }
  await deliver(tail, 'other')
  const image = tv.locator('#qr')
  await expect(image).toBeHidden()
  await deliver(tail)
  await expect(image).toBeVisible()
  await expect(image).toHaveJSProperty('naturalWidth', 384)
  await expect(tv.locator('#code')).toHaveText('ABCDE')
  await expect(tv.locator('#answer')).toBeEmpty()
  expect(await status(5)).toMatchObject([{ senderId: 'phone', data: { boardVisible: false } }])
  await deliver({ ...waiting, invite: 'WRONG!' }, 'other')
  await expect(image).toBeVisible()
  const invalid = [{ invite: 'WRONG!' }, { qr: 'https://example.org/qr' }, { qr: 'data:image/png;base64,xxx' }]
  for (const bad of invalid) {
    await deliver({ ...waiting, ...bad })
    await expect(image).toBeHidden()
    await expect(image).not.toHaveAttribute('src')
  }

  // Replay the final board in stroke order without animation frames. The
  // artist choosing a word and another sync must not restart the reveal.
  const replayInk = [
    stroke,
    { color: '#0000ff', width: 20, points: [100, 200, 900, 200] },
    { color: '#ffffff', width: 40, points: [300, 100, 300, 300] },
  ]
  const replay = tv.locator('#replay')
  await deliver({ ...waiting, game: createGame(['Ari', 'Bo'], 'easy'), strokes: replayInk })
  await expect(replay).toBeHidden()
  await expect(board).toBeHidden()
  await tv.clock.pauseAt(new Date((await tv.evaluate(() => Date.now())) + 5000))
  applyAction(game, { type: 'next' })
  game.drawingMs = 60_000
  delete game.replaySpeed
  await deliver({ ...waiting, game, strokes: [replayInk[2]] })
  await expect(replay).toBeHidden()
  await expect(board).toBeHidden()
  await deliver({ ...waiting, game, strokes: replayInk })
  await expect(replay).toHaveText('8× replay')
  await expect(replay).toBeVisible()
  await expect(tv.locator('#status')).toHaveText('Maya is picking a word…')
  await expect(image).toBeVisible()
  await expect(tv.locator('dt')).toHaveCount(2)
  await expect(tv.locator('#answer')).toBeEmpty()
  await expect(tv.locator('#clock')).toBeHidden()
  // The default plays 60 seconds in 7.5. Invalid speeds also mean 8×,
  // so a bad value cannot restart the existing replay or change its rate.
  await tv.clock.fastForward(3000)
  expect(await pixel(300, 200)).toEqual([0, 0, 255])
  expect(await pixel(800, 200)).toEqual(white)
  for (const replaySpeed of [3, 0, 999, '4']) {
    await deliver({ ...waiting, game: { ...game, replaySpeed }, strokes: replayInk })
    await expect(replay).toHaveText('8× replay')
  }
  await tv.clock.fastForward(4800)
  expect(await pixel(300, 200)).toEqual(white)
  expect(await pixel(800, 200)).toEqual([0, 0, 255])
  // Switch during the next loop. At 4× the same drawing takes 15 seconds.
  await tv.clock.fastForward(2500)
  game.replaySpeed = 4
  await deliver({ ...waiting, game, strokes: replayInk })
  await expect(replay).toHaveText('4× replay')
  await tv.clock.fastForward(6000)
  expect(await pixel(400, 400)).toEqual(red)
  expect(await pixel(300, 200)).toEqual([0, 0, 255])
  expect(await pixel(800, 200)).toEqual(white)
  applyAction(game, { type: 'ready' })
  await deliver({ ...waiting, game, strokes: replayInk })
  await deliver({ ...waiting, game, strokes: replayInk })
  for (const choice of game.choices) await expect(tv.getByText(choice, { exact: true })).toHaveCount(0)
  await tv.clock.fastForward(9300)
  expect(await pixel(300, 200)).toEqual(white)
  expect(await pixel(800, 200)).toEqual([0, 0, 255])
  await deliver({ type: 'board', strokes: [] })
  await deliver({ type: 'ink', ink: { type: 'clear' } })
  await tv.clock.fastForward(700)
  // At 16 s the final art is still on screen. At 21.2 s the next loop is
  // drawing the line and hasn't reached the eraser yet.
  expect(await pixel(800, 200)).toEqual([0, 0, 255])
  await tv.clock.fastForward(5200)
  expect(await pixel(300, 200)).toEqual([0, 0, 255])
  expect(await pixel(800, 200)).toEqual(white)
  await tv.clock.fastForward(10_300)
  expect(await pixel(300, 200)).toEqual(white)
  expect(await pixel(800, 200)).toEqual([0, 0, 255])
  // An instant turn is different from a legacy snapshot with no timing.
  await deliver({ ...waiting, game: { ...game, turn: 2, drawingMs: 0 }, strokes: replayInk })
  await tv.clock.fastForward(50)
  expect(await pixel(800, 200)).toEqual([0, 0, 255])
  await deliver({ ...waiting, game: { ...game, turn: 3, drawingMs: undefined }, strokes: replayInk })
  await tv.clock.fastForward(1200)
  expect(await pixel(300, 200)).toEqual([0, 0, 255])
  expect(await pixel(800, 200)).toEqual(white)
  for (const replaySpeed of [1, 2, 16]) {
    await deliver({ ...waiting, game: { ...game, replaySpeed }, strokes: replayInk })
    await expect(replay).toHaveText(replaySpeed + '× replay')
    await expect(tv.locator('#answer')).toBeEmpty()
  }
  await tv.clock.fastForward(4000)
  expect(await pixel(300, 200)).toEqual(white)
  expect(await pixel(800, 200)).toEqual([0, 0, 255])
  expect(await toneFrequencies()).toEqual([440, 660])
  await tv.clock.resume()

  const group = createGame(['Ari', 'Bea', 'Cam', 'Drew', 'Eva', 'Finn', 'Gia', 'Hal'], 'hard', 10)
  group.turn = 13
  group.scores = [0, 50, 110, 240, 150, 102, 0, 450]
  applyAction(group, { type: 'ready' })
  // Exercise a multi-line answer with all eight scores and the join code on screen.
  group.choices[0] = 'synchronized swimming'
  await deliver({ ...waiting, game: group })
  await expect(tv.getByText('Finn is picking a word…')).toBeVisible()
  await expect(tv.locator('#round')).toHaveText('Round 2 of 10')
  await expect(tv.locator('dt')).toHaveCount(8)
  await expect(tv.locator('dt').first()).toHaveText('Hal')
  await expect(tv.locator('.artist dt')).toHaveText('Finn')
  for (const choice of group.choices) await expect(tv.getByText(choice, { exact: true })).toHaveCount(0)
  // A new TV can first see the replay during choice. Opening the drawing
  // board interrupts the replay and its timer must never restore stale ink.
  await deliver({ ...waiting, game: group, strokes: replayInk })
  await expect(replay).toBeVisible()
  await expect(tv.locator('#status')).toHaveText('Finn is picking a word…')
  applyAction(group, { type: 'pick', index: 0 })
  await deliver({ ...waiting, game: group })
  await expect(replay).toBeHidden()
  await tv.clock.fastForward(4000)
  await expect(board.locator('path, circle')).toHaveCount(0)
  messages.length = 0
  await send({
    type: 'publish',
    game: group,
    invite: 'ABCDE',
    qr,
    strokes: [longStroke],
  })
  // The timer and QR were already visible before this multipart snapshot.
  // Wait for its last packet before delivering the next live stroke.
  await expect(board.locator('path')).toHaveCount(1)
  await expect(tv.getByRole('timer')).toBeVisible()
  await expect(image).toHaveAttribute('src', qr)
  await expect(image).toBeVisible()
  await expect(tv.locator('#answer')).toBeEmpty()
  expect(messages.length).toBeGreaterThan(1)
  expect(messages.every((packet) => Buffer.byteLength(packet) < 65536)).toBe(true)
  // A completed stroke survives the next live line. An eraser covers only its
  // intersection, and a new snapshot replaces the entire drawing.
  const blue = { ...stroke, color: '#0000ff', points: [200, 200] }
  await deliver({ type: 'ink', ink: { type: 'stroke', stroke: blue } })
  await deliver({ type: 'ink', ink: { type: 'extend', points: [500, 200, 800, 200] } })
  await expect(board.locator('path')).toHaveCount(2)
  expect(await pixel(500, 400)).toEqual(red)
  expect(await pixel(600, 200)).toEqual([0, 0, 255])
  const eraser = { color: '#ffffff', width: 40, points: [500, 100, 500, 300] }
  await deliver({ type: 'ink', ink: { type: 'stroke', stroke: eraser } })
  expect(await pixel(500, 200)).toEqual(white)
  expect(await pixel(600, 200)).toEqual([0, 0, 255])
  await deliver({ ...waiting, game: group, strokes: [stroke] })
  expect(await pixel(400, 400)).toEqual(red)
  expect(await pixel(600, 200)).toEqual(white)
  await deliver({ type: 'ink', ink: { type: 'clear' } })
  expect(await pixel(400, 400)).toEqual(white)
  await expect(board.locator('path, circle')).toHaveCount(0)
  await expect(image).toBeVisible()
  const invite = tv.getByRole('button', { name: /Scan to join/ })
  for (const [width, height] of [[1280, 720], [1280, 800], [1024, 768], [1024, 600]]) {
    await tv.setViewportSize({ width, height })
    await expect(image).toBeInViewport({ ratio: 1 })
    await expect(board).toBeInViewport({ ratio: 1 })
    await expect(tv.getByRole('timer')).toBeInViewport({ ratio: 1 })
    expect(await tv.evaluate(() => document.documentElement.scrollHeight)).toBe(height)
    await invite.tap()
    await expect(invite).toHaveAttribute('aria-pressed', 'true')
    await expect(invite).toBeInViewport({ ratio: 1 })
    expect(await image.evaluate((el) => el.clientWidth)).toBeGreaterThan(height * 0.6)
    await expect(image).toHaveAttribute('src', qr)
    await expect(tv.locator('#answer')).toBeEmpty()
    await invite.tap()
    await expect(invite).toHaveAttribute('aria-pressed', 'false')
  }
  await invite.press('Enter')
  await expect(invite).toHaveAttribute('aria-pressed', 'true')
  await tv.keyboard.press('Escape')
  await expect(invite).toHaveAttribute('aria-pressed', 'false')
  // The turn belongs to the guesser, even if another player still leads overall.
  const solved = structuredClone(group)
  solved.names[1] = 'WWWWWWWWWWWWWWWW'
  applyAction(solved, { type: 'guess', text: solved.word }, solved.deadline - 44000, 1)
  await deliver({ ...waiting, game: solved, strokes: [stroke] })
  await expect(tv.locator('#guesser')).toHaveText(solved.names[1] + ' guessed it!')
  await expect(tv.locator('#bonus')).toHaveText('+144 pts')
  await expect(tv.locator('.guesser dt')).toHaveText(solved.names[1])
  await expect(tv.locator('dt').first()).toHaveText('Hal')
  const answer = tv.locator('#answer')
  await expect(answer).toHaveText(solved.word)
  for (const [width, height] of [[1280, 720], [1024, 768], [1024, 600], [1600, 900]]) {
    await tv.setViewportSize({ width, height })
    for (const target of [banner, board, image, answer, invite, tv.locator('dl')]) await expect(target).toBeInViewport({ ratio: 1 })
    expect(await tv.evaluate(() => document.documentElement.scrollHeight)).toBe(height)
  }
  await tv.setViewportSize({ width: 1280, height: 1024 })
  await deliver({ ...waiting, game: { ...solved, word: 'jumping through hoops' }, strokes: [stroke] })
  await expect(answer).toHaveText('jumping through hoops')
  for (const label of [tv.locator('#round'), tv.locator('#code')]) {
    const fits = await label.evaluate((element) => {
      const text = document.createRange()
      text.selectNodeContents(element)
      return text.getClientRects().length === 1 && element.scrollWidth <= element.clientWidth
    })
    expect(fits).toBe(true)
  }
  await expect(invite).toBeInViewport({ ratio: 1 })
  expect(await tv.evaluate(() => document.documentElement.scrollHeight)).toBe(1024)
  const expired = structuredClone(group)
  applyAction(expired, { type: 'timeout' }, expired.deadline)
  await deliver({ ...waiting, game: expired })
  await expect(banner).toBeHidden()
  await expect(tv.locator('#status')).toHaveText('Time’s up!')
  await expect(tv.locator('.guesser')).toHaveCount(0)
  group.phase = 'finished'
  await deliver({ ...waiting, game: group })
  await expect(tv.getByText('Hal wins!')).toBeVisible()
  await expect(board).toBeHidden()
  await expect(tv.locator('#prize')).toBeInViewport({ ratio: 1 })
  await tv.locator('#prize').evaluate((img: HTMLImageElement) => img.decode())
  await expect(tv.locator('#prize')).toHaveCSS('animation-name', 'lift')
  await expect(tv.locator('#confetti i').first()).toHaveCSS('animation-name', 'flutter')
  await expect(tv.locator('#winning-score')).toHaveText('450 points')
  await expect(tv.locator('.champion dt')).toHaveText('Hal')
  await expect(tv.locator('#qr')).toBeInViewport({ ratio: 1 })
  await expect(tv.locator('#clock')).toBeEmpty()
  await deliver({ type: 'board', strokes: [stroke] })
  await expect(board.locator('circle')).toHaveCount(0)
  await tv.emulateMedia({ reducedMotion: 'reduce' })
  group.scores[1] = 450
  await deliver({ ...waiting, game: group })
  await expect(tv.getByText('Bea and Hal tie for first!')).toBeVisible()
  await expect(tv.locator('.champion')).toHaveCount(2)
  await expect(tv.locator('#prize')).toHaveCSS('animation-name', 'none')
  group.scores.fill(100)
  await deliver({ ...waiting, game: group })
  await expect(tv.getByText('It’s a tie!')).toBeVisible()
  await expect(tv.locator('#winning-score')).toHaveText('100 points each')

  // A shared phone may switch from a scored match to unbounded, nameless play.
  // Clear the previous winners and invite, and keep private choices off the wire.
  const fun = createFunGame('easy')
  fun.turn = 500
  await deliver({ ...waiting, game: { ...fun, fun: false } })
  await expect(tv.getByText('It’s a tie!')).toBeVisible()
  await deliver({ ...waiting, game: fun })
  await expect(tv.locator('#round')).toHaveText('Just for fun')
  await expect(tv.locator('#celebration')).toBeHidden()
  await expect(tv.locator('dl')).toBeHidden()
  await expect(tv.locator('dl')).toBeEmpty()
  await expect(image).not.toHaveAttribute('src')
  // Reduced motion shows the complete image immediately, including erasures.
  await deliver({ ...waiting, game: { ...fun, replaySpeed: 2 }, strokes: replayInk })
  await expect(replay).toBeVisible()
  await expect(replay).toHaveText('2× replay')
  await expect(tv.locator('#status')).toHaveText('Pass to the next artist')
  await expect(tv.locator('dl')).toBeHidden()
  await expect(image).toBeHidden()
  expect(await pixel(300, 200)).toEqual(white)
  expect(await pixel(800, 200)).toEqual([0, 0, 255])
  messages.length = 0
  applyAction(fun, { type: 'ready' })
  await send({ type: 'publish', game: fun, strokes: [] })
  await expect(tv.locator('#prompt')).toHaveText('Choosing a secret word…')
  applyAction(fun, { type: 'pick', index: 0 })
  await send({ type: 'publish', game: fun, strokes: [] })
  await send({ type: 'ink', ink: { type: 'stroke', stroke } })
  await expect(board.locator('circle')).toHaveCount(1)
  expect(await pixel(400, 400)).toEqual(red)
  await expect(tv.locator('#clock')).toBeHidden()
  await expect(tv.locator('#turn')).not.toHaveClass(/urgent/)
  await expect(tv.locator('#answer')).toBeEmpty()
  expect(await status(7)).toMatchObject([
    { data: { inkVisible: true, timerVisible: false, answerVisible: false } },
  ])
  for (const raw of messages.slice(0, 2)) {
    const packet = JSON.parse(raw)
    expect(packet.game).toMatchObject({ fun: true, choices: [], word: '' })
    expect(packet.game).not.toHaveProperty('deck')
  }

  applyAction(fun, { type: 'reveal' })
  await send({ type: 'publish', game: fun, strokes: [stroke] })
  await expect(tv.locator('#answer')).toHaveText(fun.word)
  await expect(tv.locator('#status')).toHaveText('The word was')
  expect(await pixel(400, 400)).toEqual(red)
  applyAction(fun, { type: 'next' })
  await send({ type: 'publish', game: fun, strokes: [] })
  await expect(board).toBeHidden()
  await expect(tv.locator('#answer')).toBeEmpty()
  await expect(tv.locator('#round')).toHaveText('Just for fun')
  await expect(tv.locator('#celebration')).toBeHidden()
  applyAction(fun, { type: 'ready' })
  applyAction(fun, { type: 'pick', index: 1 })
  applyAction(fun, { type: 'solved' })
  await send({ type: 'publish', game: fun, strokes: [] })
  await expect(tv.locator('#status')).toHaveText('Guessed it!')
  await expect(banner).toBeHidden()
  await expect(tv.locator('#answer')).toHaveText(fun.word)

  // A custom timer can be longer than the default minute.
  const timed = createFunGame('easy', 150)
  const now = Date.now()
  applyAction(timed, { type: 'ready' }, now)
  applyAction(timed, { type: 'pick', index: 1 }, now)
  await send({ type: 'publish', game: timed, now, strokes: [] })
  await expect(tv.getByRole('timer')).toHaveText(/^2:(30|2\d)$/)
  await expect(tv.locator('#answer')).toBeEmpty()
  await expect(tv.locator('dl')).toBeHidden()
  await send({ type: 'publish', game: timed, now: timed.deadline - 5_000, strokes: [stroke] })
  await expect(tv.locator('#turn')).toHaveClass(/urgent/)
  await expect(tv.locator('#answer')).toBeEmpty()
  applyAction(timed, { type: 'timeout' }, timed.deadline)
  await send({ type: 'publish', game: timed, strokes: [stroke] })
  await expect(tv.locator('#status')).toHaveText('Time’s up!')
  await expect(tv.locator('#answer')).toHaveText(timed.word)
  await expect(tv.locator('#clock')).toBeHidden()
  await expect(tv.locator('#turn')).not.toHaveClass(/urgent/)
  expect(await pixel(400, 400)).toEqual(red)

  await deliver({ type: 'publish', game: null, strokes: [] })
  await expect(tv.locator('#celebration')).toBeHidden()
  await expect(tv.locator('#winner')).toBeEmpty()
  await expect(image).toBeHidden()
  await deliver(waiting)
  await expect(image).toBeVisible()
  await invite.tap()
  await disconnect()
  await deliver({ type: 'sound', notes: [520], duration: 0.09 })
  expect(await toneFrequencies()).toEqual([440, 660])
  await expect(tv.locator('#invite')).toHaveAttribute('aria-pressed', 'false')
  await expect(image).not.toHaveAttribute('src')
  await expect(tv.locator('#code')).toBeEmpty()
  await expect(tv.locator('dl')).toBeEmpty()
  expect(await status(6)).toEqual([])
  const stopped = () => tv.evaluate(() => Boolean((window as unknown as Receiver).stopped))
  await tv.clock.fastForward(30_000)
  expect(await stopped()).toBe(false)
  await deliver({ type: 'hello' })
  await tv.clock.fastForward(40_000)
  expect(await stopped()).toBe(false)
  await disconnect()
  await tv.clock.fastForward(61_000)
  expect(await stopped()).toBe(true)
  await tv.close()
})
