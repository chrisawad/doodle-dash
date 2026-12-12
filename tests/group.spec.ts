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
  const choices = artist.locator('.choices > button')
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
    await expect(guest.locator('.choices > button')).toHaveCount(3)
    await expect(fourth.getByText('Bea is picking a word…')).toBeVisible()
    await expect(fourth.locator('.choices')).toHaveCount(0)
    await guest.locator('.choices > button').first().click()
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
