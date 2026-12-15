import { expect, test, type Page } from '@playwright/test'
import { peerRelay } from './peer.test.ts'

test.skip(process.env.PAGES_TEST !== '1' || process.env.SIMULATE_RTC === '1', 'Requires Pages and native WebRTC')
const root = process.env.VITE_BASE_PATH || '/doodle-dash/'
const phone = { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true }
test.use(phone)
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

type Guest = typeof window & {
  wakeTest: { channels: RTCDataChannel[]; muted: boolean; missed: number }
}

async function joinByQR(host: Page, guest: Page) {
  const [dropHostSignal, dropSignal] = await Promise.all([peerRelay(host.context()), peerRelay(guest.context())])
  await host.goto(root)
  await host.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await host.getByText('2–8 phones', { exact: true }).click()
  await host.getByPlaceholder('Enter your name').fill('Ana')
  await press(host, 'Create room')
  await expect(host.locator('svg title')).toContainText('Scan to join this game')
  await press(host, 'Copy invite link')
  await guest.goto(await host.locator('.url').innerText())

  // Drop messages only on the first channel, without a close event.
  await guest.evaluate(() => {
    const probe: Guest['wakeTest'] = { channels: [], muted: false, missed: 0 }
    Object.assign(window, { wakeTest: probe })
    const create = RTCPeerConnection.prototype.createDataChannel
    RTCPeerConnection.prototype.createDataChannel = function (...args) {
      const channel = create.apply(this, args)
      channel.addEventListener('open', () => probe.channels.push(channel))
      channel.addEventListener('message', (event) => {
        if (probe.muted && channel === probe.channels[0]) {
          event.stopImmediatePropagation()
          probe.missed++
        }
      }, true)
      return channel
    }
  })
  await guest.getByPlaceholder('Enter your name').fill('Bea')
  await press(guest, 'Join game')
  await expect(guest.getByText('Ana is picking a word…')).toBeVisible()
  return { dropHostSignal, dropSignal }
}

test('host restores signaling in place and can accept the same guest again', async ({ page: host, browser, baseURL }) => {
  const guest = await browser.newPage({ ...phone, baseURL })
  try {
    const { dropHostSignal } = await joinByQR(host, guest)
    const listening = await dropHostSignal()
    await expect.poll(listening, { timeout: 10_000 }).toBe(true)
    await pick(host)
    await expect(guest.locator('#guess')).toBeVisible()
    expect(await guest.evaluate(() => (window as Guest).wakeTest.channels.length)).toBe(1)
    await guest.reload()
    await expect(guest.locator('#guess')).toBeVisible({ timeout: 15_000 })
    await expect(guest.locator('.scores li > span')).toHaveText(['Ana', 'Bea'])
  } finally {
    await guest.close()
  }
})

test('Retry now contacts the host despite a stale offline hint and reload rejoins the original seat', async ({
  page: host, browser, baseURL,
}) => {
  const guest = await browser.newPage({ ...phone, baseURL })
  try {
    await joinByQR(host, guest)
    await pick(host)
    await expect(guest.locator('#guess')).toBeVisible()
    const ticket = () => guest.evaluate(() => sessionStorage.getItem('dd-seat'))
    const original = await ticket()
    await guest.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: false })
      window.dispatchEvent(new Event('offline'))
      const offer = RTCPeerConnection.prototype.createOffer
      RTCPeerConnection.prototype.createOffer = function (this: RTCPeerConnection) {
        const gate = new Promise<void>((resolve) => window.addEventListener('continue-test', () => resolve(), { once: true }))
        document.documentElement.dataset.tried = 'yes'
        return gate.then(() => Reflect.apply(offer, this, []))
      } as typeof offer
    })
    await expect(guest.getByText(/appears offline/)).toBeVisible()
    await press(host, 'Red')
    await host.getByRole('button', { name: 'Drawing area' }).tap()
    await press(guest, 'Retry now')
    await expect(guest.getByRole('button', { name: 'Retrying…' })).toBeDisabled()
    await expect(guest.getByRole('progressbar', { name: 'Connecting' })).toBeVisible()
    await expect(guest.getByText(/Attempt 1/)).toBeVisible()
    await expect(guest.locator('html')).toHaveAttribute('data-tried', 'yes')
    for (const viewport of [{ width: 568, height: 320 }, { width: 320, height: 568 }, phone.viewport]) {
      await guest.setViewportSize(viewport)
      const retry = guest.getByRole('button', { name: 'Retrying…' })
      const reload = guest.getByRole('button', { name: 'Reload & rejoin' })
      await expect(retry).toBeInViewport({ ratio: 1 })
      await expect(reload).toBeInViewport({ ratio: 1 })
      await expect(reload).toHaveCSS('border-top-style', 'solid')
      const a = (await retry.boundingBox())!
      const b = (await reload.boundingBox())!
      expect(Math.abs(a.width - b.width)).toBeLessThan(1)
      expect(a.height).toBe(b.height)
      if (viewport.width < viewport.height) expect(b.y).toBeGreaterThan(a.y + a.height)
      else expect(b.x).toBeGreaterThan(a.x + a.width)
    }
    await guest.evaluate(() => window.dispatchEvent(new Event('continue-test')))
    await expect(guest.locator('#guess')).toBeVisible()
    expect(await ticket()).toBe(original)
    await guest.evaluate(() => window.dispatchEvent(new Event('offline')))
    await Promise.all([guest.waitForEvent('load'), press(guest, 'Reload & rejoin')])
    await expect(guest.locator('#guess')).toBeVisible()
    expect(await ticket()).toBe(original)
    await expect(guest.locator('.scores li > span')).toHaveText(['Ana', 'Bea'])
    await expect(guest.locator('.secret, .choices, .queued-notice')).toHaveCount(0)
    await expect.poll(() => guest.locator('canvas').evaluate((el: HTMLCanvasElement) =>
      el.getContext('2d')!.getImageData(el.width / 2, el.height / 2, 1, 1).data[1],
    )).toBeLessThan(100)
    await expect(host.getByText(/Waiting for .* to reconnect/)).toHaveCount(0)
  } finally {
    await guest.close()
  }
})

async function pick(page: Page) {
  await press(page, 'I’m ready')
  await page.locator('.choices > button').first().click()
  await expect(page.locator('.secret')).toBeVisible()
}

for (const longSleep of [true, false]) {
  const title = longSleep
    ? 'QR guest wakes after signaling loss and refreshes the same working data channel'
    : 'QR guest returning after a short switch replaces a silent channel with the original seat'
  test(title, async ({ page: host, browser, baseURL }) => {
    test.setTimeout(45_000)
    const guest = await browser.newPage({ ...phone, baseURL })
    try {
      const { dropSignal } = await joinByQR(host, guest)
      await pick(host)
      await press(host, 'Guessed it!')
      await expect(guest.getByText('Bea guessed it!')).toBeVisible()
      const scores = await guest.locator('.scores b').allInnerTexts()
      expect(scores).toEqual(['50 pts', expect.stringMatching(/^1\d\d pts$/)])
      const ticket = () => guest.evaluate(() => sessionStorage.getItem('dd-seat'))
      const original = await ticket()
      expect(original).toContain('guest-')

      await guest.evaluate((longSleep) => {
        const probe = (window as Guest).wakeTest
        probe.muted = true
        Object.defineProperties(document, {
          hidden: { configurable: true, value: true },
          visibilityState: { configurable: true, value: 'hidden' },
        })
        // Age only the visibility event, leaving all timers and clocks real.
        const now = Date.now
        if (longSleep) Date.now = () => now() - 10_000
        try {
          document.dispatchEvent(new Event('visibilitychange'))
        } finally {
          Date.now = now
        }
      }, longSleep)
      if (longSleep) await dropSignal()
      await press(host, 'Next turn')
      await expect(host.getByText('Bea is picking a word…')).toBeVisible()
      await expect.poll(() => guest.evaluate(() => (window as Guest).wakeTest.missed)).toBeGreaterThan(0)
      await expect(guest.getByText('Bea guessed it!')).toBeVisible()
      await guest.evaluate((longSleep) => {
        const probe = (window as Guest).wakeTest
        if (longSleep) probe.muted = false
        Object.defineProperties(document, {
          hidden: { configurable: true, value: false },
          visibilityState: { configurable: true, value: 'visible' },
        })
        document.dispatchEvent(new Event('visibilitychange'))
      }, longSleep)

      // The host sends no new gameplay messages until this catches up.
      await expect(guest.getByText('Bea, you’re up!')).toBeVisible({ timeout: 15_000 })
      expect(await guest.evaluate(() => (window as Guest).wakeTest.channels.length)).toBe(longSleep ? 1 : 2)
      expect(await ticket()).toBe(original)
      for (const page of [host, guest]) {
        await expect(page.locator('.scores li > span')).toHaveText(['Ana', 'Bea'])
        await expect(page.locator('.scores b')).toHaveText(scores)
        await expect(page.locator('.next-game, .queued-notice')).toHaveCount(0)
        await expect(page.getByText(/Waiting for .* to reconnect/)).toHaveCount(0)
      }
      await pick(guest)
      await press(guest, 'Red')
      // Hold the wake response until after the artist has made a mark.
      await guest.evaluate(() => {
        const channel = (window as Guest).wakeTest.channels.at(-1)!
        const held: MessageEvent[] = []
        function hold(event: MessageEvent) {
          event.stopImmediatePropagation()
          held.push(event)
          document.documentElement.dataset.held = 'yes'
        }
        channel.addEventListener('message', hold, true)
        window.addEventListener('release-board', () => {
          channel.removeEventListener('message', hold, true)
          for (const event of held) channel.dispatchEvent(new MessageEvent('message', { data: event.data }))
        }, { once: true })
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
      })
      await expect(guest.locator('html')).toHaveAttribute('data-held', 'yes')
      await guest.getByRole('button', { name: 'Drawing area' }).tap()
      await guest.evaluate(() => window.dispatchEvent(new Event('release-board')))
      await expect(host.locator('#guess')).toBeVisible()
      await expect(host.locator('.secret, .choices')).toHaveCount(0)
      for (const page of [host, guest]) {
        await expect.poll(() => page.locator('canvas').evaluate((el: HTMLCanvasElement) => {
          const pixel = el.getContext('2d')!.getImageData(el.width / 2, el.height / 2, 1, 1).data
          return pixel[0] > 220 && pixel[1] < 100 && pixel[2] < 100
        })).toBe(true)
      }
    } finally {
      await guest.close()
    }
  })
}
