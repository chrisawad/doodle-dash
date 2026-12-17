import { expect, test, type Page } from '@playwright/test'

const pages = process.env.PAGES_TEST === '1'
const root = pages ? process.env.VITE_BASE_PATH || '/doodle-dash/' : '/'
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
test.use(phone)

async function setup(page: Page, lobbyOpenDelay = 30) {
  if (pages) {
    const { peerRelay } = await import('./peer.test.ts')
    await peerRelay(page.context(), lobbyOpenDelay)
  }
  await page.goto(root)
  await page.getByText('2–8 phones', { exact: true }).click()
  await expect(page.locator('#private')).toBeChecked()
}

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

async function enterPublic(page: Page, nickname: string) {
  await page.locator('label[for=public]').click()
  await expect(page.getByRole('button', { name: 'Create public game' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Join public game' })).toHaveCount(1)
  await page.getByPlaceholder('Enter a nickname').fill(nickname)
}

async function joinAndWait(page: Page) {
  await press(page, 'Join public game')
  await expect(page.getByText('Waiting for another player…')).toBeVisible({ timeout: 15_000 })
}

async function oneHardRound(page: Page, nickname: string) {
  await enterPublic(page, nickname)
  await page.locator('label[for=hard]').click()
  await page.locator('#seconds').fill('150')
  await press(page, 'Fewer rounds')
  await press(page, 'Fewer rounds')
}

// Simulate a phone suspending both sockets. The signaling service can keep
// the previous room registration longer than the browser keeps its socket.
async function suspendHost(page: Page, holdCode = false) {
  const code: string = await page.evaluate(() => JSON.parse(sessionStorage.getItem('dd-seat')!).code)
  let attempts = 0
  if (holdCode) {
    await page.context().routeWebSocket(url => holdCode && url.searchParams.get('id') === 'doodle-dash-v1-' + code, socket => {
      attempts++
      socket.send(JSON.stringify({ type: 'ID-TAKEN' }))
    })
  }
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false })
    window.dispatchEvent(new Event('offline'))
  })
  await expect(page.getByText(/appears offline/)).toBeVisible()
  return {
    code,
    attempts: () => attempts,
    release: () => { holdCode = false },
    wake: () => page.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true })
      Object.defineProperty(document, 'hidden', { configurable: true, value: false })
      document.dispatchEvent(new Event('visibilitychange'))
      window.dispatchEvent(new Event('online'))
    }),
  }
}

test('a lone public host can find a matching player after sleep when the old code stays occupied', async ({
  page, browser, baseURL,
}) => {
  test.skip(!pages, 'Requires the Pages signaling service')
  test.setTimeout(45_000)
  const other = await browser.newPage({ ...phone, baseURL })
  try {
    await Promise.all([setup(page), setup(other)])
    await Promise.all([oneHardRound(page, 'Fern'), oneHardRound(other, 'Maple')])
    await joinAndWait(page)
    const suspended = await suspendHost(page, true)
    expect(suspended.attempts()).toBe(0)
    await page.clock.install()
    await suspended.wake()
    const waiting = page.getByText(/No answer yet/)
    await expect(waiting).toBeVisible()
    // Put the game down again while a retry is scheduled. It must not pair
    // with another player until the host is back.
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await page.clock.fastForward(2000)
    await joinAndWait(other)
    await expect(waiting).toBeVisible()
    expect(suspended.attempts()).toBe(1)
    await suspended.wake()
    await expect(page.getByText('Maple is picking a word…')).toBeVisible({ timeout: 14_000 })
    await expect(other.locator('.scores li > span')).toHaveText(['Maple', 'Fern'])
    await expect(page.locator('.round-tag')).toContainText(/Round 1 of 1.*hard/i)
    expect(await page.evaluate(code => sessionStorage.getItem('doodle-dash-v1-' + code), suspended.code)).toBeNull()
    await page.reload()
    await expect(page.getByText('Maple is picking a word…')).toBeVisible({ timeout: 10_000 })
    await solveTurn(other, page, 'Fern')
  } finally {
    await other.close()
  }
})

test('an empty public lobby replaces an unavailable QR invite and accepts the new link', async ({
  page: host, browser, baseURL,
}) => {
  test.skip(!pages, 'Requires the Pages signaling service')
  test.setTimeout(45_000)
  const guest = await browser.newPage({ ...phone, baseURL })
  try {
    await Promise.all([setup(host), setup(guest)])
    await host.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await enterPublic(host, 'Fern')
    await joinAndWait(host)
    const open = host.getByRole('main').getByRole('button', { name: 'Show QR code' })
    const shortcut = host.getByRole('banner').getByRole('button', { name: 'Show QR code' })
    const dialog = host.getByRole('dialog', { name: 'Invite players' })
    await expect(shortcut).toBeVisible()
    await expect(open).toBeInViewport({ ratio: 1 })
    await open.press('Enter')
    await expect(dialog.locator('svg title')).toHaveText('Scan to join')
    const original = await dialog.locator('.room-code').innerText()
    const suspended = await suspendHost(host, true)
    await expect(dialog).toHaveCount(0)
    await expect(shortcut).toHaveCount(0)
    await suspended.wake()
    await expect(host.getByText(/Your invite changed/)).toBeVisible({ timeout: 15_000 })
    await open.click()
    const code = await dialog.locator('.room-code').innerText()
    expect(code).not.toBe(original)
    await press(host, 'Copy invite link')
    const href = await dialog.locator('.url').innerText()
    expect(href).toBe(new URL(root + '?join=' + code + '&invite=1', host.url()).href)
    await press(host, 'Close')
    await shortcut.click()
    await expect(dialog.locator('.room-code')).toHaveText(code)
    await press(host, 'Close')
    await guest.goto(href)
    await guest.getByPlaceholder('Enter your name').fill('Pine')
    await press(guest, 'Join game')
    await expect(guest.getByText('Fern is picking a word…')).toBeVisible()
    await expect(host.locator('.scores li > span')).toHaveText(['Fern', 'Pine'])
  } finally {
    await guest.close()
  }
})

test('a public host keeps a usable invite after sleep and never rematches a started game', async ({
  page: host, browser, baseURL,
}) => {
  test.skip(!pages, 'Requires the Pages signaling service')
  test.setTimeout(45_000)
  const guest = await browser.newPage({ ...phone, baseURL })
  try {
    await Promise.all([setup(host), setup(guest)])
    await Promise.all([oneHardRound(host, 'Fern'), oneHardRound(guest, 'Pine')])
    await joinAndWait(host)
    const ticket = () => host.evaluate(() => sessionStorage.getItem('dd-seat'))
    const original = await ticket()
    const waiting = await suspendHost(host)
    await waiting.wake()
    await expect(host.getByText('Waiting for another player…')).toBeVisible()
    expect(await ticket()).toBe(original)
    await press(guest, 'Join public game')
    await expect(guest.getByText('Fern is picking a word…')).toBeVisible({ timeout: 12_000 })
    await solveTurn(host, guest, 'Pine')
    const scores = await host.locator('.scores b').allTextContents()
    const active = await suspendHost(host, true)
    // With the in-memory board gone, the saved match must still be protected.
    await host.reload()
    await expect.poll(active.attempts, { timeout: 8_000 }).toBeGreaterThanOrEqual(2)
    active.release()
    await expect(host.getByText('Pine guessed it!')).toBeVisible({ timeout: 12_000 })
    await expect(guest.getByText(/Waiting for .* to reconnect/)).toHaveCount(0, { timeout: 12_000 })
    expect(await ticket()).toBe(original)
    await expect(host.locator('.scores b')).toHaveText(scores)
    await expect(host.locator('.scores li > span')).toHaveText(['Fern', 'Pine'])
  } finally {
    await guest.close()
  }
})

test('a public search ignores a private host and leaves its code usable', async ({
  page,
  browser,
  baseURL,
}) => {
  const guest = await browser.newPage({ ...phone, baseURL })
  try {
    await Promise.all([setup(page), setup(guest)])
    await page.getByPlaceholder('Enter your name').fill('Ash')
    await press(page, 'Create room')
    const code = await page.locator('.room-code').innerText()
    await enterPublic(guest, 'Fern')
    await joinAndWait(guest)
    await expect(page.locator('.room-code')).toHaveText(code)
    await press(guest, 'Leave game')
    await guest.getByText('2–8 phones', { exact: true }).click()
    await press(guest, 'Join with a code')
    await guest.getByPlaceholder('Enter your name').fill('Fern')
    await guest.getByLabel('Room code').fill(code)
    await press(guest, 'Join game')
    await expect(guest.getByText('Ash is picking a word…')).toBeVisible()
    await expect(page.locator('.scores li > span')).toHaveText(['Ash', 'Fern'])
  } finally {
    await guest.close()
  }
})

test('difficulty, rounds and turn length must each match a waiting game', async ({ page, browser, baseURL }) => {
  test.setTimeout(60_000)
  const [level, rounds, time] = await Promise.all(
    Array.from({ length: 3 }, () => browser.newPage({ ...phone, baseURL })),
  )
  const players = [page, level, rounds, time]
  try {
    await Promise.all(players.map((p) => setup(p)))
    await Promise.all(players.map((p, i) => enterPublic(p, ['Fern', 'Rose', 'Ivy', 'Lily'][i])))
    await joinAndWait(page)
    await level.locator('label[for=medium]').click()
    await press(rounds, 'More rounds')
    await time.locator('#seconds').fill('61')
    await Promise.all([level, rounds, time].map(joinAndWait))
    await expect(page.getByText('Waiting for another player…')).toBeVisible()
    await Promise.all(players.map((p) => press(p, 'Leave game')))
  } finally {
    await Promise.all([level, rounds, time].map((p) => p.close()))
  }
})

test('public discovery still finds the room when the lobby cannot open a data channel', async ({
  page: host,
  browser,
  baseURL,
}) => {
  test.skip(!pages || process.env.SIMULATE_RTC === '1', 'Requires Pages and native WebRTC')
  const guest = await browser.newPage({ ...phone, baseURL })
  try {
    await Promise.all([setup(host), setup(guest)])
    await Promise.all([enterPublic(host, 'Ash'), enterPublic(guest, 'Fern')])
    await joinAndWait(host)
    // Allow only offers through the lobby. A room can still negotiate its own
    // route, but neither lobby peer can complete a WebRTC handshake.
    await Promise.all([host, guest].map(page => page.evaluate(() => {
      const send = WebSocket.prototype.send
      WebSocket.prototype.send = function (data) {
        if (typeof data === 'string') {
          const frame = JSON.parse(data)
          if (frame.dst?.startsWith('doodle-dash-lobby-')) {
            if (frame.type !== 'OFFER') return
            if (frame.payload?.metadata?.code) document.documentElement.dataset.inviteSent = 'yes'
          }
        }
        send.call(this, data)
      }
    })))
    await press(guest, 'Join public game')
    await expect(guest.getByText('Ash is picking a word…')).toBeVisible({ timeout: 15_000 })
    await expect(host.locator('html')).toHaveAttribute('data-invite-sent', 'yes')
    await expect(host.locator('.scores li > span')).toHaveText(['Ash', 'Fern'])
  } finally {
    await guest.close()
  }
})

test('simultaneous public joins make one game even with different Kids preferences', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(45_000)
  const other = await browser.newPage({ ...phone, baseURL })
  try {
    // A second player can reach the listing before the first player gets OPEN.
    await Promise.all([setup(page, 900), setup(other, 900)])
    await Promise.all([enterPublic(page, 'Leaf'), enterPublic(other, 'Snow')])
    await other.locator('label[for=kids]').click()
    await expect(page.locator('#kids')).toBeChecked()
    await expect(other.locator('#kids')).not.toBeChecked()
    await Promise.all([page, other].map((p) => press(p, 'Join public game')))
    const names = page.locator('.scores li > span')
    await expect(names).toHaveCount(2, { timeout: 20_000 })
    const order = await names.allTextContents()
    expect([...order].sort()).toEqual(['Leaf', 'Snow'])
    await expect(other.locator('.scores li > span')).toHaveText(order)
    const [artist, guesser] = order[0] === 'Leaf' ? [page, other] : [other, page]
    await expect(artist.locator('#kids')).toBeChecked({ checked: artist === page })
    await expect(guesser.getByText(order[0] + ' is picking a word…')).toBeVisible()
  } finally {
    await other.close()
  }
})

async function solveTurn(artist: Page, guesser: Page, player: string) {
  await press(artist, 'I’m ready')
  const choices = artist.locator('.pick-word')
  await expect(choices).toHaveCount(3)
  await expect(guesser.locator('.choices')).toHaveCount(0)
  const word = (await choices.first().textContent())!
  await choices.first().click()
  await expect(guesser.locator('#guess')).toBeVisible()
  await expect(guesser.locator('.secret')).toHaveCount(0)
  for (const view of [artist, guesser]) await expect(view.getByRole('timer')).toHaveText(/^2:[0-3]\d$/)
  await press(artist, 'Red')
  await artist.getByRole('button', { name: 'Drawing area' }).tap()
  await expect
    .poll(() =>
      guesser.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
        const context = canvas.getContext('2d')!
        const pixel = context.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data
        return pixel[0] > 220 && pixel[1] < 100 && pixel[2] < 100
      }),
    )
    .toBe(true)
  await guesser.locator('#guess').fill(word)
  await press(guesser, 'Send guess')
  for (const view of [artist, guesser]) {
    await expect(view.getByText(player + ' guessed it!')).toBeVisible()
    await expect(view.locator('.word')).toHaveText(word)
  }
}

test('matching public games use custom settings and stop matching once play begins', async ({
  page: host,
  browser,
  baseURL,
}) => {
  test.setTimeout(60_000)
  const guest = await browser.newPage({ ...phone, baseURL })
  const other = await browser.newPage({ ...phone, baseURL })
  try {
    await Promise.all([setup(host), setup(guest), setup(other)])
    await Promise.all([oneHardRound(host, 'Oak'), oneHardRound(guest, 'Pine'), oneHardRound(other, 'Maple')])
    await joinAndWait(host)
    await press(guest, 'Join public game')
    await expect(guest.getByText('Oak is picking a word…')).toBeVisible({ timeout: 15_000 })
    for (const view of [host, guest]) {
      await expect(view.locator('.round-tag')).toContainText(/Round 1 of 1.*hard/i)
      await expect(view.locator('.scores li > span')).toHaveText(['Oak', 'Pine'])
    }
    await joinAndWait(other)
    await expect(host.locator('.next-game')).toHaveCount(0)
    await solveTurn(host, guest, 'Pine')
    await press(host, 'Next turn')
    await solveTurn(guest, host, 'Oak')
    await press(guest, 'Final scores')
    await expect(host.getByText('Final scores')).toBeVisible()
    await expect(guest.getByText('Final scores')).toBeVisible()
    await expect(host.locator('.scores b')).toHaveText([/^\d{3} pts$/, /^\d{3} pts$/])
    await expect(guest.locator('.scores b')).toHaveText(await host.locator('.scores b').allTextContents())
    await expect(guest.getByRole('button', { name: 'Change game settings' })).toHaveCount(0)
    await press(host, 'Change game settings')
    const dialog = host.getByRole('dialog', { name: 'Next game' })
    await expect(dialog.locator('#hard')).toBeChecked()
    await expect(dialog.locator('#rounds')).toHaveText('1')
    await expect(dialog.locator('#seconds')).toHaveValue('150')
    await dialog.locator('label[for=medium]').click()
    await press(host, 'Close')
    await expect(host.getByText('Final scores')).toBeVisible()
    await press(host, 'Change game settings')
    await expect(dialog.locator('#hard')).toBeChecked()
    await dialog.locator('label[for=easy]').click()
    await press(host, 'Start next game')
    for (const view of [host, guest]) {
      await expect(view.locator('.round-tag')).toContainText(/Round 1 of 1.*easy/i)
      await expect(view.locator('.scores li > span')).toHaveText(['Oak', 'Pine'])
      await expect(view.locator('.scores b')).toHaveText(['0 pts', '0 pts'])
    }
    await expect(other.getByText('Waiting for another player…')).toBeVisible()
  } finally {
    await Promise.all([guest.close(), other.close()])
  }
})
