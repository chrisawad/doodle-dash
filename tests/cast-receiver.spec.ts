import { expect, test } from '@playwright/test'
import { createCanvas, loadImage } from '@napi-rs/canvas'
import { QRCodeSVG } from 'qrcode.react'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { build } from 'vite'
import { applyAction, createGame } from '../src/game.ts'
import type { Request } from '../src/protocol.ts'

type Display = Extract<Request, { type: 'publish' | 'ink' }> & { qr?: string }
type Sender = Window & { DoodleCast: typeof import('../src/cast.ts') }
type Receiver = Window & {
  touchOptimized: boolean
  deliver(namespace: string, data: object, senderId?: string): void
  disconnect(senderId: string): void
  replies: object[]
}

test.use({ hasTouch: true })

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
  const origin = 'https://drawing.example/game/'
  for (const file of ['receiver.html', 'receiver.js', 'wordmark.svg']) {
    await tv.route(origin + file, (route) => route.fulfill({ path: 'public/' + file }))
  }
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
        stop() {},
        start(options) { window.touchOptimized = options.uiConfig?.touchScreenOptimizedApp },
      }
      window.cast = { framework: {
        CastReceiverContext: { getInstance: () => context },
        system: { EventType: { SENDER_DISCONNECTED: 'disconnect' }, MessageType: { JSON: 'JSON' } }
      }}
    `,
      }),
  )
  await tv.goto(origin + 'receiver.html')
  expect(await tv.evaluate(() => (window as unknown as Receiver).touchOptimized)).toBe(true)
  const ns = 'urn:x-cast:com.doodledash.display'
  const status = (requestId: number) =>
    tv.evaluate(
      async ({ ns, requestId }) => {
        const receiver = window as unknown as Receiver
        receiver.replies.length = 0
        receiver.deliver(ns, { type: 'getDisplayStatus', requestId }, 'another-phone')
        receiver.deliver(ns, { type: 'getDisplayStatus', requestId: 'bad' })
        receiver.deliver(ns, { type: 'getDisplayStatus', requestId })
        await new Promise(requestAnimationFrame)
        return receiver.replies
      },
      { ns, requestId },
    )
  expect(await status(1)).toEqual([])
  const messages: string[] = []
  await page.exposeFunction('bridge', async (ns: string, data: object) => {
    messages.push(JSON.stringify(data))
    await tv.evaluate(({ ns, data }) => (window as unknown as Receiver).deliver(ns, data), { ns, data })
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
        getCurrentSession() { return { sendMessage: bridge } },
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
  const game = createGame(['Ada', 'Maya'], 'medium')
  applyAction(game, { type: 'ready' })
  // Even if a caller passes its private game, choices and deck must stay off the wire.
  await send({ type: 'publish', game, strokes: [] })
  await expect(tv.getByText('Ada is picking a word…')).toBeVisible()
  const choices = [...game.choices]
  applyAction(game, { type: 'pick', index: 0 })
  const stroke = { color: '#ff0000', width: 15, points: [400, 400] }
  await send({ type: 'publish', game, now: Date.now(), strokes: [] })
  await expect(tv.getByRole('timer')).toBeVisible()
  await send({ type: 'ink', ink: { type: 'stroke', stroke } })
  await send({ type: 'ink', ink: { type: 'extend', points: [600, 400] } })
  const pixel = () =>
    tv
      .locator('canvas')
      .evaluate((el) => (el as HTMLCanvasElement).getContext('2d')!.getImageData(500, 400, 1, 1).data[1])
  await expect.poll(pixel).toBe(0)
  expect(await status(2)).toEqual([
    {
      ns,
      senderId: 'phone',
      data: {
        type: 'displayStatus',
        requestId: 2,
        boardVisible: true,
        strokeCount: 1,
        timerVisible: true,
        answerVisible: false,
      },
    },
  ])
  await send({ type: 'ink', ink: { type: 'undo' } })
  await expect.poll(pixel).toBe(255)
  expect(await status(3)).toMatchObject([{ data: { strokeCount: 0, answerVisible: false } }])
  expect(messages.join('')).not.toContain('"deck"')
  for (const choice of choices) expect(messages.join('')).not.toContain('"' + choice + '"')

  applyAction(game, { type: 'solved' })
  await send({ type: 'publish', game, strokes: [{ ...stroke, points: Array(18000).fill(400) }] })
  await expect(tv.locator('#answer')).toHaveText(game.word)
  expect(await status(4)).toMatchObject([{ data: { timerVisible: false, answerVisible: true } }])
  expect(messages.filter((packet) => packet.includes('"type":"part"')).length).toBeGreaterThan(1)
  expect(messages.every((packet) => Buffer.byteLength(packet) < 65536)).toBe(true)

  // A large QR snapshot may be the very first frame after a sender resumes.
  // The receiver must bind the reassembled message to the original sender.
  const disconnect = () => tv.evaluate(() => (window as unknown as Receiver).disconnect('phone'))
  await disconnect()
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
  const group = createGame(['Ari', 'Bea', 'Cam', 'Drew', 'Eva', 'Finn', 'Gia', 'Hal'], 'hard', 10)
  group.turn = 13
  group.scores = [0, 50, 110, 240, 150, 102, 0, 450]
  applyAction(group, { type: 'ready' })
  await deliver({ ...waiting, game: group })
  await expect(tv.getByText('Finn is picking a word…')).toBeVisible()
  await expect(tv.locator('#round')).toHaveText('Round 2 of 10')
  await expect(tv.locator('dt')).toHaveCount(8)
  await expect(tv.locator('dt').first()).toHaveText('Hal')
  await expect(tv.locator('.artist dt')).toHaveText('Finn')
  for (const choice of group.choices) await expect(tv.getByText(choice, { exact: true })).toHaveCount(0)
  applyAction(group, { type: 'pick', index: 0 })
  messages.length = 0
  await send({
    type: 'publish',
    game: group,
    invite: 'ABCDE',
    qr,
    strokes: [{ ...stroke, points: Array(18000).fill(400) }],
  })
  await expect(tv.getByRole('timer')).toBeVisible()
  await expect(image).toHaveAttribute('src', qr)
  await expect(tv.locator('#answer')).toBeEmpty()
  expect(messages.length).toBeGreaterThan(1)
  expect(messages.every((packet) => Buffer.byteLength(packet) < 65536)).toBe(true)
  const invite = tv.getByRole('button', { name: /Scan to join/ })
  for (const [width, height] of [[1280, 720], [1280, 800], [1024, 768], [1024, 600]]) {
    await tv.setViewportSize({ width, height })
    await expect(image).toBeInViewport({ ratio: 1 })
    await expect(tv.locator('canvas')).toBeInViewport({ ratio: 1 })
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
  group.phase = 'finished'
  await deliver({ ...waiting, game: group })
  await expect(tv.getByText('Hal wins!')).toBeVisible()
  await deliver({ type: 'publish', game: null, strokes: [] })
  await expect(image).toBeHidden()
  await deliver(waiting)
  await expect(image).toBeVisible()
  await invite.tap()
  await disconnect()
  await expect(tv.locator('#invite')).toHaveAttribute('aria-pressed', 'false')
  await expect(image).not.toHaveAttribute('src')
  await expect(tv.locator('#code')).toBeEmpty()
  await expect(tv.locator('dl')).toBeEmpty()
  expect(await status(6)).toEqual([])
  await tv.close()
})
