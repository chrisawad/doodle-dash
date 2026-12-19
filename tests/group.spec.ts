import { expect, test, type Page } from '@playwright/test'

const pages = process.env.PAGES_TEST === '1'
const root = pages ? process.env.VITE_BASE_PATH || '/doodle-dash/' : '/'
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
test.use(phone)

async function prepare(page: Page) {
  if (pages) {
    const { peerRelay } = await import('./peer.test.ts')
    await peerRelay(page.context())
  }
  // Let Copy invite link show the same URL as the QR without writing to the system clipboard.
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
}

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

async function join(page: Page, url: string, name: string) {
  await page.goto(url)
  await page.getByPlaceholder('Enter your name').fill(name)
  await press(page, 'Join game')
}

async function invitation(page: Page, code: string) {
  await press(page, 'Show QR code')
  const dialog = page.getByRole('dialog', { name: 'Invite players' })
  await expect(dialog.locator('svg title')).toHaveText('Scan to join')
  await expect(dialog.locator('.room-code')).toHaveText(code)
  await expect(dialog.getByRole('button', { name: 'Start next game' })).toHaveCount(0)
  await press(page, 'Copy invite link')
  const url = await dialog.locator('.url').innerText()
  expect(url).toBe(new URL(root + '?join=' + code + '&invite=1', page.url()).href)
  await press(page, 'Close')
  return url
}

async function pick(artist: Page) {
  await press(artist, 'I’m ready')
  const choices = artist.locator('.pick-word')
  await expect(choices).toHaveCount(3)
  const word = await choices.first().innerText()
  await choices.first().click()
  await expect(artist.locator('.secret')).toHaveText(word)
  return word
}

async function draw(artist: Page) {
  await press(artist, 'Red')
  await artist.getByRole('button', { name: 'Drawing area' }).tap()
}

async function expectInk(page: Page, red: boolean) {
  const canvas = page.locator('.ink-frame canvas')
  await expect(canvas).toBeVisible()
  await expect
    .poll(() =>
      canvas.evaluate((el: HTMLCanvasElement) => {
        const pixel = el.getContext('2d')!.getImageData(el.width / 2, el.height / 2, 1, 1).data
        return pixel[0] > 220 && pixel[1] < 100 && pixel[2] < 100
      }),
    )
    .toBe(red)
}

async function guess(player: Page, word: string) {
  await player.locator('#guess').fill(word)
  await press(player, 'Send guess')
}

test('only the host can change settings for the next game while keeping the QR guest and TV', async ({
  page: host,
  browser,
  baseURL,
}) => {
  test.setTimeout(60_000)
  const guest = await browser.newPage({ ...phone, baseURL })
  const tv = await browser.newPage({ viewport: { width: 1366, height: 768 }, baseURL })
  const views = [host, guest, tv]
  const seats = () => Promise.all([host, guest].map((page) => page.evaluate(() => sessionStorage.getItem('dd-seat'))))
  try {
    await Promise.all(views.map(prepare))
    await host.goto(root)
    await host.getByText('2–8 phones', { exact: true }).click()
    await host.getByPlaceholder('Enter your name').fill('Ana')
    await press(host, 'Fewer rounds')
    await press(host, 'Fewer rounds')
    await press(host, 'Create room')
    const code = await host.locator('.room-code').innerText()
    await press(host, 'Copy invite link')
    const url = await host.locator('.url').innerText()
    await join(guest, url, 'Bea')
    await expect(guest.getByText('Ana is picking a word…')).toBeVisible()
    const originalSeats = await seats()
    for (const seat of originalSeats) expect(seat).toContain(code)
    await press(host, 'Cast to TV')
    const tvLink = host.getByRole('link', { name: 'Open TV view' })
    await expect(tvLink).toBeVisible()
    await tv.goto((await tvLink.getAttribute('href'))!)
    await expect(tv.getByText('Ana is picking a word…')).toBeVisible()
    await press(host, 'Close')
    const tvInvite = await invitation(tv, code)

    const first = await pick(host)
    await draw(host)
    await expectInk(tv, true)
    await guess(guest, first)
    await expect(tv.locator('.round-winner h2')).toHaveText('Bea guessed it!')
    await expect(tv.locator('.word')).toHaveText(first)
    await press(host, 'Next turn')
    await expect(tv.getByText('Bea is picking a word…')).toBeVisible()
    await expect(tv.locator('.round-winner, .word')).toHaveCount(0)
    const second = await pick(guest)
    await draw(guest)
    await expectInk(tv, true)
    await guess(host, second)
    await expect(tv.locator('.round-winner h2')).toHaveText('Ana guessed it!')
    await press(host, 'Final scores')
    for (const view of views) {
      await expect(view.getByText('Final scores', { exact: true })).toBeVisible()
      await expect(view.locator('.scores b')).toHaveText([/^\d{3} pts$/, /^\d{3} pts$/])
      if (view !== host) await expect(view.getByRole('button', { name: 'Change game settings' })).toHaveCount(0)
    }

    await press(host, 'Change game settings')
    const settings = host.getByRole('dialog', { name: 'Next game' })
    await expect(settings).toBeVisible()
    for (const [width, height] of [[320, 568], [568, 320], [390, 844]]) {
      await host.setViewportSize({ width, height })
      await expect(settings.getByRole('button', { name: 'Start next game' })).toBeInViewport({ ratio: 1 })
      expect(await settings.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    }
    await settings.locator('label').filter({ hasText: 'hard' }).click()
    await settings.getByRole('button', { name: 'More rounds' }).click()
    await settings.getByLabel('Seconds per turn').fill('150')
    for (const viewer of [guest, tv]) {
      await expect(viewer.getByRole('dialog')).toHaveCount(0)
      await expect(viewer.getByText('Final scores', { exact: true })).toBeVisible()
    }
    await settings.getByRole('button', { name: 'Start next game' }).click()
    await expect(settings).toBeHidden()
    for (const view of views) {
      await expect(view.locator('.round-tag')).toContainText(/Round 1 of 2.*hard/i)
      await expect(view.locator('.scores li > span')).toHaveText(['Ana', 'Bea'])
      await expect(view.locator('.scores b')).toHaveText(['0 pts', '0 pts'])
      await expect(view.locator('.round-winner, .word, .secret, .choices, .art-replay')).toHaveCount(0)
      for (const word of [first, second]) await expect(view.getByText(word, { exact: true })).toHaveCount(0)
    }
    expect(await seats()).toEqual(originalSeats)
    expect(await invitation(tv, code)).toBe(tvInvite)
    const next = await pick(host)
    for (const view of views) await expect(view.getByRole('timer')).toHaveText(/^2:[0-3]\d$/)
    for (const viewer of [guest, tv]) {
      await expect(viewer.getByText(next, { exact: true })).toHaveCount(0)
      await expectInk(viewer, false)
    }
  } finally {
    await Promise.all([guest.close(), tv.close()])
  }
})

test('a watching TV retries the same private room if its first offer during host handoff goes unanswered', async ({
  page: host, browser, baseURL,
}) => {
  test.skip(!pages || process.env.SIMULATE_RTC === '1', 'Requires Pages and native WebRTC')
  test.setTimeout(45_000)
  const guest = await browser.newPage({ ...phone, baseURL })
  const third = await browser.newPage({ ...phone, baseURL })
  const tv = await browser.newPage({ viewport: { width: 1280, height: 720 }, baseURL })
  try {
    await Promise.all([host, guest, third, tv].map(prepare))
    await tv.clock.install()
    await host.goto(root)
    await host.getByText('2–8 phones').click()
    await host.getByPlaceholder('Enter your name').fill('Ana')
    await press(host, 'Create room')
    const code = await host.locator('.room-code').innerText()
    const invite = root + '?join=' + code
    await tv.goto(root + '?tv=' + code)
    await expect(tv.getByText('Ready to watch')).toBeVisible()
    await join(guest, invite, 'Bea')
    await expect(guest.getByText('Ana is picking a word…')).toBeVisible()
    await join(third, invite, 'Cal')
    await expect(third.locator('.queued-notice')).toBeVisible()
    await press(host, 'Show QR code')
    await press(host, 'Start next game')
    await expect(tv.locator('.scores b')).toHaveCount(3)

    // Drop just the first TV offer after the original host releases the code.
    // Unlike a missing-room response, a silent offer expires on the connection deadline.
    await tv.evaluate(() => {
      const send = WebSocket.prototype.send
      WebSocket.prototype.send = function (data) {
        if (typeof data === 'string' && JSON.parse(data).type === 'OFFER') {
          WebSocket.prototype.send = send
          document.documentElement.dataset.dropped = 'yes'
          return
        }
        send.call(this, data)
      }
    })
    await press(host, 'Leave game')
    await expect(tv.locator('html')).toHaveAttribute('data-dropped', 'yes', { timeout: 10_000 })
    await expect(guest.locator('.scores li > span')).toHaveText(['Bea', 'Cal'], { timeout: 15_000 })
    await tv.clock.fastForward(21_000)
    await expect(tv.locator('.scores li > span')).toHaveText(['Bea', 'Cal'], { timeout: 10_000 })
    expect(new URL(tv.url()).searchParams.get('tv')).toBe(code)
    await pick(guest)
    await draw(guest)
    await expectInk(tv, true)
    await expect(tv.locator('.choices, .word, .secret, #guess')).toHaveCount(0)
  } finally {
    await Promise.all([guest, third, tv].map(p => p.close()))
  }
})

test('QR guests watch until a fresh game, then keep playing through guest and host departures', async ({
  page: host,
  browser,
  baseURL,
}) => {
  test.setTimeout(90_000)
  const guest = await browser.newPage({ ...phone, baseURL })
  const third = await browser.newPage({ ...phone, baseURL })
  const fourth = await browser.newPage({ ...phone, baseURL })
  const tv = await browser.newPage({ viewport: { width: 1366, height: 768 }, baseURL })
  const players = [host, guest, third, fourth]
  try {
    await Promise.all([...players, tv].map(prepare))
    await host.goto(root)
    await host.getByText('2–8 phones', { exact: true }).click()
    await host.getByPlaceholder('Enter your name').fill('Ana')
    await press(host, 'Create room')
    const code = await host.locator('.room-code').innerText()
    await join(guest, root + '?join=' + code, 'Bea')
    await expect(guest.getByText('Ana is picking a word…')).toBeVisible()
    await press(guest, 'Cast to TV')
    const tvLink = guest.getByRole('link', { name: 'Open TV view' })
    await expect(tvLink).toBeVisible()
    await tv.goto((await tvLink.getAttribute('href'))!)
    await expect(tv.locator('.tv-invite svg title')).toHaveText('Scan to join')
    await press(guest, 'Close')

    const word = await pick(host)
    await draw(host)
    await expectInk(tv, true)
    const url = await invitation(tv, code)
    await join(third, url, 'Cal')
    await expect(third.locator('.queued-notice')).toBeVisible()
    await join(fourth, await invitation(guest, code), 'Dee')
    for (const view of [...players, tv]) {
      await expect(view.locator('.next-game')).toContainText('Cal, Dee')
      await expect(view.locator('.scores li > span')).toHaveText(['Ana', 'Bea'])
      await expect(view.getByRole('button', { name: 'Show QR code' })).toBeVisible()
    }
    for (const view of [third, fourth, tv]) {
      await expectInk(view, true)
      await expect(view.locator('.secret, .choices, .word, #guess, .solved')).toHaveCount(0)
      await expect(view.getByText(word, { exact: true })).toHaveCount(0)
    }
    await guess(guest, word)
    await expect(third.locator('.word')).toHaveText(word)
    await expect(third.getByRole('button', { name: 'Next turn' })).toHaveCount(0)
    await expect(host.locator('.scores b')).toHaveText(['50 pts', /^1\d\d pts$/])
    await press(host, 'Next turn')
    await press(guest, 'I’m ready')
    await expect(guest.locator('.pick-word')).toHaveCount(3)
    await expect(fourth.getByText('Bea is picking a word…')).toBeVisible()
    await expect(fourth.locator('.choices')).toHaveCount(0)
    await guest.locator('.pick-word').first().click()
    await press(guest, 'Guessed it!')
    await press(guest, 'Next turn')
    await expect(host.locator('.round-tag')).toContainText('Round 2 of 3')
    await pick(host)
    await draw(host)
    await expectInk(third, true)
    expect(await invitation(third, code)).toBe(url)
    await press(host, 'Show QR code')
    const dialog = host.getByRole('dialog', { name: 'Invite players' })
    await expect(host.locator('.secret')).toBeHidden()
    await expect(dialog).toContainText('Cal, Dee')
    await dialog.getByRole('button', { name: 'Start next game' }).click()
    for (const view of [...players, tv]) {
      await expect(view.locator('.scores li > span')).toHaveText(['Ana', 'Bea', 'Cal', 'Dee'])
      await expect(view.locator('.scores b')).toHaveText(Array(4).fill('0 pts'))
      await expect(view.locator('.round-tag')).toContainText('Round 1 of 3')
      await expect(view.locator('.queued-notice, .next-game')).toHaveCount(0)
    }

    const first = await pick(host)
    await expectInk(third, false)
    await guess(third, first)
    await expect(host.getByText('Cal guessed it!')).toBeVisible()
    await expect(host.locator('.scores b')).toHaveText(['50 pts', '0 pts', /^1\d\d pts$/, '0 pts'])
    const calScore = await host.locator('.scores b').nth(2).innerText()
    await press(host, 'Next turn')
    await pick(guest)
    await press(guest, 'Guessed it!')
    const winners = guest.getByRole('dialog', { name: 'Who guessed it?' })
    await expect(winners.getByRole('button', { name: 'Bea' })).toHaveCount(0)
    await winners.getByRole('button', { name: 'Dee', exact: true }).click()
    await expect(host.getByText('Dee guessed it!')).toBeVisible()
    await expect(host.locator('.scores b')).toHaveText(['50 pts', '50 pts', calScore, /^1\d\d pts$/])
    await press(host, 'Next turn')

    // Both departing players have points, neither is drawing.
    const answer = await pick(third)
    await draw(third)
    await expectInk(fourth, true)
    await press(fourth, 'Leave game')
    await expect(fourth.getByRole('button', { name: 'Start game' })).toBeVisible()
    for (const view of [host, guest, third]) {
      await expect(view.locator('.scores li > span')).toHaveText(['Ana', 'Bea', 'Cal'])
      await expect(view.locator('.scores b')).toHaveText(['50 pts', '50 pts', calScore])
      await expectInk(view, true)
    }
    await press(host, 'Leave game')
    await expect(host.getByRole('button', { name: 'Start game' })).toBeVisible()
    for (const view of [guest, third]) {
      await expect(view.locator('.scores li > span')).toHaveText(['Bea', 'Cal'], { timeout: 20_000 })
      await expect(view.locator('.scores b')).toHaveText(['50 pts', calScore])
      await expectInk(view, true)
    }
    await expect(third.locator('.secret')).toHaveText(answer)
    await expect(guest.locator('.secret, .choices')).toHaveCount(0)
    await press(third, 'Undo')
    await expectInk(guest, false)
    await draw(third)
    await expectInk(guest, true)
    await guess(guest, answer)
    await expect(third.getByText('Bea guessed it!')).toBeVisible()
    await expect(third.locator('.scores em')).toHaveText([/^\+1\d\d$/, '+50'])
    await press(guest, 'Next turn')
    await expect(third.getByText('Bea is picking a word…')).toBeVisible()
    await expect(guest.locator('.round-tag')).toContainText('Round 2 of 3')
  } finally {
    await Promise.all([guest, third, fourth, tv].map((view) => view.close()))
  }
})
