import { createHash, randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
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

async function fixture(host: Page, guest: Page, blocked: boolean, pause = false) {
  const calls: string[] = []
  const matches = new Map<
    string,
    { commitment: string; host: string; guest?: string; redeemed: Set<string> }
  >()
  for (const [page, seat] of [
    [host, 'host'],
    [guest, 'guest'],
  ] as const) {
    await peerRelay(page.context())
    await page.addInitScript(localIce, blocked)
    await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', (route) => {
      calls.push('widget')
      return route.fulfill({
        contentType: 'text/javascript',
        body: `window.turnstile = {
          render(element, options) {
            if (options.sitekey !== 'fixture' || options.action !== 'game_relay') throw Error('Unexpected verification')
            if (${!pause}) queueMicrotask(() => options.callback(options.cData))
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
        return reply({ match, session, sitekey: 'fixture' })
      }
      const match = matches.get(data.match)
      if (match) {
        if (path === 'join' && seat === 'guest' && !match.guest && hash(data.secret) === match.commitment) {
          match.guest = randomUUID()
          return reply({ session: match.guest, sitekey: 'fixture' })
        }
        if (data.session && data.session === match[seat]) {
          const ticket = data.session + '-ticket'
          if (path === 'ticket') return match.guest ? reply({ ticket }) : reply({}, 409)
          if (
            path === 'credentials' &&
            match.guest &&
            !match.redeemed.has(seat) &&
            data.ticket === ticket &&
            data.turnstileToken === hash(data.match + ':' + data.session)
          ) {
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
  await guest.goto(root + '?join=' + code)
  await guest.getByPlaceholder('Enter your name').fill('Bea')
  await press(guest, 'Join game')
  return { calls, matches }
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

test('canceling verification on a saved seat closes both dialogs and leaves a manual retry', async ({
  page: host,
  browser,
  baseURL,
}) => {
  test.setTimeout(50_000)
  const guest = await browser.newPage({ ...phone, baseURL })
  try {
    const { calls, matches } = await fixture(host, guest, false, true)
    await expect(guest.getByText('Ana is picking a word…')).toBeVisible()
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
    expect(await seat()).toBe(original)
    expect(calls).not.toContain('credentials')
    await press(guest, 'Retry now')
    await expect(verify(guest)).toBeVisible({ timeout: 18_000 })
    expect(matches.size).toBe(2)
    expect(await seat()).toBe(original)
  } finally {
    await guest.close()
  }
})
