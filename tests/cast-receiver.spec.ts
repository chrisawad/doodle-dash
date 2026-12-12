import { expect, test } from '@playwright/test'
import { build } from 'vite'
import { applyAction, createGame } from '../src/game.ts'
import type { Request } from '../src/protocol.ts'

type Display = Extract<Request, { type: 'publish' | 'ink' }>
type Sender = Window & { DoodleCast: typeof import('../src/cast.ts') }
type Receiver = Window & {
  deliver(namespace: string, data: object, senderId?: string): void
  replies: object[]
}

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
        addEventListener() {},
        start(options) { this.namespaces = options.customNamespaces },
      }
      window.cast = { framework: {
        CastReceiverContext: { getInstance: () => context },
        system: { EventType: { SENDER_DISCONNECTED: 'disconnect' }, MessageType: { JSON: 'JSON' } }
      }}
    `,
      }),
  )
  await tv.goto(origin + 'receiver.html')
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
  await tv.close()
})
