import { createHash, randomUUID } from 'node:crypto'
import { devices, expect, test, type Page } from '@playwright/test'
import { peerRelay } from './peer.test.ts'

test.skip(
  process.env.PAGES_TEST !== '1' || process.env.SIMULATE_RTC === '1' || !process.env.VITE_TURN_WORKER_URL,
  'Requires a Pages build with the TURN Worker configured and native WebRTC',
)
const root = process.env.VITE_BASE_PATH || '/doodle-dash/'
const phone = {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  serviceWorkers: 'block' as const,
}
const android = { ...phone, userAgent: devices['Pixel 9'].userAgent }
test.use(phone)
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const hash = (text: string) => createHash('sha256').update(text).digest('hex')

// Keep native WebRTC and real data channels, but exchange no direct candidates
// on a blocked network. Only a connection with a grant can then use local ICE.
function localIce(blockDirect: boolean) {
  function local(config?: RTCConfiguration): RTCConfiguration {
    if (config?.iceTransportPolicy === 'relay') {
      document.documentElement.dataset.relaySeat = config.iceServers?.find((s) => s.username)?.username
    }
    return { ...config, iceServers: [], iceTransportPolicy: 'all' }
  }
  window.RTCPeerConnection = class extends RTCPeerConnection {
    relayed: boolean
    constructor(config?: RTCConfiguration) {
      super(local(config))
      this.relayed = config?.iceTransportPolicy === 'relay'
      this.addEventListener(
        'icecandidate',
        (event) => {
          if (blockDirect && !this.relayed) event.stopImmediatePropagation()
        },
        true,
      )
    }
    override setConfiguration(config?: RTCConfiguration) {
      this.relayed = config?.iceTransportPolicy === 'relay'
      super.setConfiguration(local(config))
    }
  }
}

async function fixture(host: Page, guest: Page, blocked: boolean, pause = false, others: Page[] = []) {
  const allAtOnce = others.length === 7
  let release!: () => void
  const allRequested = new Promise<void>(resolve => { release = resolve })
  const delayed = new Set<string>()
  const proofs = new Set<string>()
  const firstAttempt = new Set<string>()
  const tickets = new Map<string, string>()
  const calls: string[] = []
  const matches = new Map<
    string,
    { commitment: string; host: string; guest?: string; redeemed: Set<string> }
  >()
  for (const [page, seat] of [
    [host, 'host'],
    [guest, 'guest'],
    ...others.map(page => [page, 'guest'] as const),
  ] as const) {
    await peerRelay(page.context())
    await page.addInitScript(localIce, blocked)
    // Advance only the Worker's quota wait, never WebRTC or game timers.
    if (allAtOnce) await page.addInitScript(() => {
      const original = window.setTimeout.bind(window)
      window.setTimeout = ((fn: TimerHandler, ms?: number, ...args: unknown[]) =>
        original(fn, ms === 61_000 ? 100 : ms, ...args)) as typeof window.setTimeout
    })
    await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (route) => {
      calls.push('widget')
      return route.fulfill({
        contentType: 'text/javascript',
        body: `window.turnstile = {
          render(element, options) {
            if (options.sitekey !== 'fixture' || options.action !== 'game_relay') throw Error('Unexpected verification')
            if (document.querySelectorAll('.relay-check[open]').length !== 1) throw Error('Verification dialogs overlapped')
            if (${!pause}) queueMicrotask(() => options.callback(options.cData + '.' + crypto.randomUUID()))
            return 'widget'
          },
          remove() {}
        }
        window[new URL(document.currentScript.src).searchParams.get('onload')]()`,
      })
    })
    await page.route(/\/v1\//, async (route) => {
      const request = route.request()
      const path = new URL(request.url()).pathname.split('/').at(-1)!
      const headers = { 'Access-Control-Allow-Origin': '*' }
      if (request.method() === 'OPTIONS')
        return route.fulfill({
          status: 204,
          headers: {
            ...headers,
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Allow-Methods': 'POST',
          },
        })
      const reply = (json: object, status = 200) => route.fulfill({ json, status, headers })
      calls.push(path)
      expect(request.postData()).not.toMatch(/(?:host|guest)-[A-Z2-9]{32}/)
      const data = request.postDataJSON()
      if (path === 'matches' && seat === 'host' && data.hostPeer !== data.guestPeer && data.game) {
        const match = randomUUID()
        const session = randomUUID()
        matches.set(match, { commitment: data.guestCommitment, host: session, redeemed: new Set() })
        if (allAtOnce) {
          // Refuse to release the first offer until all eight are pending.
          if (matches.size === 8) release()
          await allRequested
        }
        return reply({ match, session, sitekey: 'fixture' })
      }
      const match = matches.get(data.match)
      if (match) {
        if (path === 'join' && seat === 'guest' && !match.guest && hash(data.secret) === match.commitment) {
          match.guest = randomUUID()
          return reply({ session: match.guest, sitekey: 'fixture' })
        }
        if (data.session && data.session === match[seat]) {
          if (path === 'ticket') {
            if (!match.guest) return reply({}, 409)
            const ticket = randomUUID()
            tickets.set(data.session, ticket)
            return reply({ ticket })
          }
          if (
            path === 'credentials' &&
            match.guest &&
            !match.redeemed.has(seat) &&
            data.ticket === tickets.get(data.session) &&
            data.turnstileToken.split('.')[0] === hash(data.match + ':' + data.session)
          ) {
            tickets.delete(data.session)
            if (proofs.has(data.turnstileToken)) return reply({}, 403)
            proofs.add(data.turnstileToken)
            firstAttempt.add(data.session)
            if (allAtOnce && firstAttempt.size > 12 && !delayed.has(data.session)) {
              delayed.add(data.session)
              return reply({}, 429)
            }
            match.redeemed.add(seat)
            return reply({
              iceServers: [{ urls: 'turn:localhost:3478', username: seat, credential: 'fixture' }],
            })
          }
        }
      }
      return reply({}, 403)
    })
  }
  await host.goto(root)
  await host.getByText('2–8 phones', { exact: true }).click()
  await host.getByPlaceholder('Enter your name').fill('Ana')
  await press(host, 'Create room')
  const code = await host.locator('.room-code').innerText()
  expect(calls).toEqual([])
  const guests = [guest, ...others.slice(0, -1)]
  await Promise.all(guests.map(async (page, index) => {
    await page.goto(root + '?join=' + code)
    await expect(page.getByText('Trouble connecting?')).toHaveCount(0)
    await page.getByPlaceholder('Enter your name').fill(['Bea', 'Cal', 'Dee', 'Eva', 'Fay', 'Gia', 'Hal'][index])
  }))
  await Promise.all([
    ...guests.map(page => press(page, 'Join game')),
    others.at(-1)?.goto(root + '?tv=' + code),
  ])
  return { calls, matches, code, delayed }
}

for (const blocked of [false, true]) {
  const title = blocked
    ? 'an answered but stalled connection verifies both peers and restores the drawing on a relayed rejoin'
    : 'direct play and rejoining require no verification or relay requests'
  test(title, async ({ page: host, browser, baseURL }) => {
    test.setTimeout(65_000)
    const guest = await browser.newPage({ ...phone, baseURL })
    try {
      const { calls, matches } = await fixture(host, guest, blocked)
      await expect(guest.getByText('Ana is picking a word…')).toBeVisible({ timeout: 22_000 })
      const seat = () => guest.evaluate(() => sessionStorage.getItem('dd-seat'))
      const original = await seat()
      expect(original).toContain('guest-')
      await press(host, 'I’m ready')
      const choice = host.locator('.pick-word').first()
      const word = await choice.innerText()
      await choice.click()
      await press(host, 'Red')
      await host.getByRole('button', { name: 'Drawing area' }).tap()
      for (const attempt of [1, 2]) {
        if (attempt === 2) await guest.reload()
        await expect(guest.locator('#guess')).toBeVisible({ timeout: 22_000 })
        await expect(guest.locator('.scores li > span')).toHaveText(['Ana', 'Bea'])
        await expect(guest.locator('.secret, .choices, .queued-notice')).toHaveCount(0)
        expect(await seat()).toBe(original)
        await expect
          .poll(() =>
            guest.locator('.ink-frame canvas').evaluate((el: HTMLCanvasElement) => {
              const pixel = el.getContext('2d')!.getImageData(el.width / 2, el.height / 2, 1, 1).data
              return pixel[0] > 220 && pixel[1] < 100 && pixel[2] < 100
            }),
          )
          .toBe(true)
        if (blocked) {
          expect(matches.size).toBe(attempt)
          expect([...matches.values()].at(-1)!.redeemed).toEqual(new Set(['host', 'guest']))
          await expect(host.locator('html')).toHaveAttribute('data-relay-seat', 'host')
          await expect(guest.locator('html')).toHaveAttribute('data-relay-seat', 'guest')
        } else expect(calls).toEqual([])
      }
      await guest.locator('#guess').fill(word)
      await press(guest, 'Send guess')
      await expect(host.getByText('Bea guessed it!')).toBeVisible()
    } finally {
      await guest.close()
    }
  })
}

test('Android connection help stays folded until requested and clears when the room changes', async ({
  page: host,
  browser,
  baseURL,
}) => {
  const guest = await browser.newPage({ ...android, baseURL })
  try {
    await fixture(host, guest, true, true)
    const dialog = guest.getByRole('dialog', { name: 'Verify to connect' })
    await expect(dialog).toBeVisible({ timeout: 15_000 })
    await expect(host.getByRole('dialog', { name: 'Verify to connect' })).toBeVisible()
    await expect(host.getByText('Trouble connecting?')).toHaveCount(0)
    const toggle = guest.getByText('Trouble connecting?')
    const steps = guest.getByText(/Nearby devices/)
    await expect(steps).toBeHidden()
    await toggle.click()
    await expect(steps).toBeVisible()
    await expect(dialog).toBeVisible()
    await press(guest, 'Cancel')
    await expect(guest.getByRole('alert')).toContainText('backup connection')
    await expect(toggle).toBeVisible()
    await expect(steps).toBeHidden()
    await toggle.press('Enter')
    await expect(steps).toBeVisible()
    await toggle.press('Space')
    await expect(steps).toBeHidden()
    await guest.locator('#room').clear()
    await expect(toggle).toHaveCount(0)
  } finally {
    await guest.close()
  }
})

test('canceling verification on a saved seat closes both dialogs and leaves a manual retry', async ({
  page: host,
  browser,
  baseURL,
}) => {
  test.setTimeout(50_000)
  const guest = await browser.newPage({ ...android, baseURL })
  try {
    const { calls, matches } = await fixture(host, guest, false, true)
    await expect(guest.getByText('Ana is picking a word…')).toBeVisible()
    await expect(guest.getByText('Trouble connecting?')).toHaveCount(0)
    const seat = () => guest.evaluate(() => sessionStorage.getItem('dd-seat'))
    const original = await seat()
    // Block both endpoints for new connections only.
    await host.evaluate(localIce, true)
    await guest.addInitScript(localIce, true)
    // A slow answer leaves less than six seconds before the normal 9s
    // resume deadline. The first attempt should still reach verification.
    await guest.addInitScript(() => {
      const remote = RTCPeerConnection.prototype.setRemoteDescription
      let first = true
      RTCPeerConnection.prototype.setRemoteDescription = async function (description) {
        if (first) {
          first = false
          await new Promise((resolve) => setTimeout(resolve, 4000))
        }
        return Reflect.apply(remote, this, [description])
      }
    })
    await guest.reload()
    const verify = (p: Page) => p.getByRole('dialog', { name: 'Verify to connect' })
    await expect(verify(guest)).toBeVisible({ timeout: 18_000 })
    await expect(verify(host)).toBeVisible()
    await verify(guest).getByRole('button', { name: 'Cancel' }).click()
    for (const page of [host, guest]) await expect(verify(page)).toHaveCount(0)
    await expect(guest.getByText(/Nearby devices/)).toBeHidden()
    await guest.getByText('Trouble connecting?').click()
    await expect(guest.getByText(/Nearby devices/)).toBeVisible()
    expect(await seat()).toBe(original)
    expect(calls).not.toContain('credentials')
    await press(guest, 'Retry now')
    await expect(guest.locator('.reconnect details')).toHaveCount(0)
    await expect(verify(guest)).toBeVisible({ timeout: 18_000 })
    await expect(guest.getByText(/Nearby devices/)).toBeHidden()
    expect(matches.size).toBe(2)
    expect(await seat()).toBe(original)
  } finally {
    await guest.close()
  }
})

test('seven guests and a private TV relay together and wait out a shared IP window', async ({
  page: host, browser, baseURL,
}) => {
  test.setTimeout(180_000)
  const guests = await Promise.all(Array.from({ length: 7 }, () => browser.newPage({ ...phone, baseURL })))
  const tv = await browser.newPage({ ...phone, baseURL, viewport: { width: 1366, height: 768 } })
  const screens = [...guests, tv]
  try {
    const { matches, code, delayed, calls } = await fixture(host, guests[0], true, false, screens.slice(1))
    await expect.poll(() => matches.size, { timeout: 35_000 }).toBe(8)
    await expect.poll(() => [...matches.values()].filter(match => match.redeemed.size === 2).length,
      { timeout: 35_000 }).toBe(8)
    expect(delayed.size).toBe(4)
    expect(calls.filter(path => path === 'credentials')).toHaveLength(20)
    for (const page of [host, tv]) {
      await expect(page.locator('.next-game')).toContainText(/,.*?,.*?,.*?,.*?,/, { timeout: 20_000 })
    }
    // The QR disappears when all eight places are taken.
    await expect(tv.locator('.tv-invite')).toHaveCount(0)
    const seat = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('dd-seat') || '{}'))
    // The host may see the last seat before its welcome reaches that phone.
    const savedSeats = () => Promise.all(guests.map(seat))
    await expect.poll(async () => (await savedSeats()).filter(item => item.token).length).toBe(7)
    const saved = await savedSeats()
    expect(new Set(saved.map(item => item.token)).size).toBe(7)
    expect(saved.every(item => item.code === code && item.token.startsWith('guest-'))).toBe(true)
    expect((await seat(tv)).token).toBeUndefined()
    await press(host, 'Show QR code')
    await press(host, 'Start next game')
    const names = ['Ana', 'Bea', 'Cal', 'Dee', 'Eva', 'Fay', 'Gia', 'Hal']
    await Promise.all([host, ...screens].map(async page => {
      await expect(page.locator('.scores b')).toHaveText(Array(8).fill('0 pts'))
      expect((await page.locator('.scores li > span').allTextContents()).sort()).toEqual(names)
    }))
    await press(host, 'I’m ready')
    const choice = host.locator('.pick-word').first()
    const word = await choice.innerText()
    await choice.click()
    await press(host, 'Red')
    await host.getByRole('button', { name: 'Drawing area' }).tap()
    await Promise.all(screens.map(async page => {
      await expect(page.locator('.secret,.choices')).toHaveCount(0)
      await expect(page.getByText(word, { exact: true })).toHaveCount(0)
      await expect.poll(() => page.locator('.ink-frame canvas').evaluate((canvas: HTMLCanvasElement) => {
        const [r, g, b] = canvas.getContext('2d')!.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data
        return r > 220 && g < 100 && b < 100
      })).toBe(true)
    }))
    await expect(tv.locator('#guess')).toHaveCount(0)
    await guests[6].locator('#guess').fill(word)
    await press(guests[6], 'Send guess')
    await expect(host.getByText('Hal guessed it!')).toBeVisible()
    await expect(tv.locator('.round-winner h2')).toHaveText('Hal guessed it!')
    expect(await savedSeats()).toEqual(saved)

    // A freed seat reopens the existing invite. The other players retain
    // their scores and don't have to start a new room.
    await press(guests[1], 'Leave game')
    await expect(tv.locator('.tv-invite svg title')).toHaveText('Scan to join')
    const remaining = names.filter(name => name !== 'Cal')
    for (const page of [host, tv]) {
      await expect(page.locator('.scores b')).toHaveCount(7)
      expect((await page.locator('.scores li > span').allTextContents()).sort()).toEqual(remaining)
      await expect(page.locator('.scores li').filter({ hasText: 'Hal' }).locator('b')).toHaveText(/^1\d\d pts$/)
    }
    expect((await savedSeats()).filter((_, i) => i !== 1)).toEqual(saved.filter((_, i) => i !== 1))
  } finally {
    await Promise.all(screens.map(page => page.close()))
  }
})
