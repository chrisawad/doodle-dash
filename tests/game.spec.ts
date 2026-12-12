import { test, expect, type Page } from '@playwright/test'

const pages = process.env.PAGES_TEST === '1'
const root = pages ? process.env.VITE_BASE_PATH || '/doodle-dash/' : '/'
async function prepare(page: Page) {
  if (pages) {
    const { peerRelay } = await import('./peer.test.ts')
    await peerRelay(page.context())
  }
}

test.beforeEach(async ({ page }) => prepare(page))

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
async function oneRound(page: Page) {
  await expect(page.locator('#rounds')).toHaveText('3')
  await press(page, 'Fewer rounds')
  await press(page, 'Fewer rounds')
  await page.locator('label[for=hard]').click()
  await expect(page.locator('#hard')).toBeChecked()
}
async function tvScreen(page: Page) {
  await press(page, 'Cast to TV')
  const link = page.getByRole('link', { name: 'Open TV view' })
  await expect(link).toBeVisible()
  const screen = await page
    .context()
    .browser()!
    .newPage({ viewport: { width: 1366, height: 768 } })
  await prepare(screen)
  const tvUrl = new URL((await link.getAttribute('href'))!)
  expect(tvUrl.pathname).toBe(root)
  await screen.goto(tvUrl.href)
  await expect(screen.getByText('Ready to watch')).toBeVisible()
  await press(page, 'Close')
  return screen
}
async function pick(page: Page) {
  await press(page, 'I’m ready')
  const options = page.locator('.choices>button')
  await expect(options).toHaveCount(3)
  const words = await options.allTextContents()
  expect(new Set(words).size).toBe(3)
  await options.first().click()
  await expect(page.getByRole('timer')).toBeVisible()
  return words[0]
}
const marked = (page: Page) =>
  page
    .locator('canvas')
    .first()
    .evaluate((el: HTMLCanvasElement) => {
      const ctx = el.getContext('2d')!
      const rgba = ctx.getImageData(0, 0, el.width, el.height).data
      for (let i = 0; i < rgba.length; i += 4)
        if (rgba[i] > 220 && rgba[i + 1] < 100 && rgba[i + 2] < 100) return true
      return false
    })
async function draw(page: Page) {
  await press(page, 'Red')
  const frame = await page.locator('canvas').boundingBox()
  const { x, y, width, height } = frame!
  await page.mouse.move(x + width * 0.2, y + height * 0.4)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.7, y + height * 0.6, { steps: 10 })
  await page.mouse.up()
  await expect.poll(() => marked(page)).toBe(true)
}

test('pass and play keeps choices private, accepts spoken answers, hands off and times out', async ({
  page,
}) => {
  await page.goto(root)
  const tv = await tvScreen(page)
  await page.getByPlaceholder('Player 1').fill('Jamie')
  await page.getByPlaceholder('Player 2').fill('Jamie')
  await press(page, 'Start game')
  await expect(page.getByRole('alert')).toHaveText('Choose two different names.')
  await page.getByPlaceholder('Player 2').fill('Sam')
  await oneRound(page)
  await press(page, 'Start game')
  await expect(page.getByText('Pass to Jamie')).toBeVisible()
  await expect(tv.getByText('Jamie is picking a word…')).toBeVisible()
  const word = await pick(page)
  await expect(page.getByText('Show word')).toBeVisible()
  await expect(tv.getByText('Jamie is drawing')).toBeVisible()
  await expect(tv.locator('.secret,.choices')).toHaveCount(0)
  await press(page, 'Show word')
  await expect(page.locator('.secret')).toHaveText(word)
  await page.locator('.secret').click()
  await draw(page)
  await expect.poll(() => marked(tv)).toBe(true)
  await press(page, 'Undo')
  await expect.poll(() => marked(tv)).toBe(false)
  await draw(page)
  await press(page, 'Guessed it!')
  for (const view of [page, tv]) {
    await expect(view.locator('.word')).toHaveText(word)
    await expect(view.getByRole('timer')).toHaveCount(0)
    await expect(view.locator('.scores em').first()).toHaveText('+50')
  }
  await press(page, 'Next turn')
  await expect(page.getByText('Pass to Sam')).toBeVisible()
  await expect(page.locator('.round-tag')).toContainText('hard')
  const later = await pick(page)
  expect(later).not.toBe(word)
  await page.clock.install()
  await page.clock.fastForward(61000)
  await expect(page.getByText('Time’s up!')).toBeVisible()
  await expect(tv.getByText('No points this turn.')).toBeVisible()
  await press(page, 'Final scores')
  await expect(page.getByText('Sam wins!')).toBeVisible()
  await press(page, 'Play again')
  await expect(page.getByText('Pass to Jamie')).toBeVisible()
  await press(page, 'Leave game')
  await press(page, 'Keep playing')
  await press(page, 'Leave game')
  await page.getByRole('dialog').getByText('Leave game', { exact: true }).click()
  await expect(page.getByText('Start game')).toBeVisible()
  await tv.close()
})

test('two phones sync with TV, resume, and credit both spoken and typed guesses', async ({
  page,
  browser,
}) => {
  await page.goto(root)
  await page.getByText('Two phones').click()
  await page.getByPlaceholder('Enter your name').fill('Ana')
  await oneRound(page)
  await press(page, 'Create room')
  const code = await page.locator('.room-code').textContent()
  const tv = await tvScreen(page)
  const friend = await browser.newPage({ viewport: { width: 375, height: 700 } })
  await prepare(friend)
  await friend.goto(root + '?join=' + code)
  await friend.getByPlaceholder('Enter your name').fill('Toby')
  await press(friend, 'Join game')
  await expect(friend.getByText('Ana is picking a word…')).toBeVisible()
  await expect(friend.locator('.choices')).toHaveCount(0)
  const word = await pick(page)
  await draw(page)
  await expect.poll(() => marked(friend)).toBe(true)
  await friend.reload()
  await expect.poll(() => marked(friend)).toBe(true)
  await expect.poll(() => marked(tv)).toBe(true)
  await friend.locator('#guess').fill('deliberately wrong')
  await press(friend, 'Send guess')
  await expect(friend.getByText(/didn’t match/)).toBeVisible()
  await expect(page.getByText(/deliberately wrong/)).toBeVisible()
  await expect(friend.getByText('Guessed it!')).toHaveCount(0)
  await press(page, 'Guessed it!')
  for (const view of [page, tv, friend]) {
    await expect(view.locator('.word')).toHaveText(word)
    await expect(view.locator('.scores em').first()).toHaveText('+50')
    await expect(view.locator('.scores em').last()).toHaveText(/^\+1\d\d$/)
    await expect(view.getByRole('timer')).toHaveCount(0)
  }
  await press(friend, 'Next turn')
  const answer = await pick(friend)
  await draw(friend)
  await expect.poll(() => marked(page)).toBe(true)
  await expect.poll(() => marked(tv)).toBe(true)
  await page.locator('#guess').fill(answer.toUpperCase())
  await press(page, 'Send guess')
  await expect(friend.getByText('Ana guessed it!')).toBeVisible()
  await press(page, 'Final scores')
  await expect(tv.getByText('Final scores')).toBeVisible()
  await expect(friend.locator('.scores').innerText()).resolves.toBe(await page.locator('.scores').innerText())
  await press(page, 'Play again')
  await expect(friend.getByText('Ana is picking a word…')).toBeVisible()
  await tv.close()
  await friend.close()
})

test('a remote player leaving ends the private TV session before another game can start', async ({
  page,
  browser,
}) => {
  await page.goto(root)
  await page.getByText('Two phones').click()
  await page.getByPlaceholder('Enter your name').fill('Ana')
  await press(page, 'Create room')
  const code = await page.locator('.room-code').textContent()
  const tv = await tvScreen(page)
  const guest = await browser.newPage()
  try {
    await prepare(guest)
    await guest.goto(root + '?join=' + code)
    await guest.getByPlaceholder('Enter your name').fill('Toby')
    await press(guest, 'Join game')
    await expect(tv.getByText('Ana is picking a word…')).toBeVisible()
    await press(guest, 'Leave game')
    await guest.getByRole('dialog').getByText('Leave game', { exact: true }).click()
    await expect(page.getByText('The other player left the game.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cast to TV' })).toBeVisible()
    await expect(tv.getByRole('button', { name: 'Watch game' })).toBeVisible()
    await page.getByText('Pass & play').click()
    await page.getByPlaceholder('Player 1').fill('Rae')
    await page.getByPlaceholder('Player 2').fill('Lee')
    await press(page, 'Start game')
    await expect(page.getByText('Pass to Rae')).toBeVisible()
    await expect(tv.getByRole('button', { name: 'Watch game' })).toBeVisible()
  } finally {
    await tv.close()
    await guest.close()
  }
})

test('landscape phones keep the drawing area, clock and spoken guess control within reach', async ({
  page,
}) => {
  await page.goto(root)
  await page.getByPlaceholder('Player 1').fill('Alex')
  await page.getByPlaceholder('Player 2').fill('Sam')
  await press(page, 'Start game')
  await pick(page)
  for (const [width, height] of [
    [844, 390],
    [640, 360],
    [932, 430],
    [1366, 768],
    [320, 640],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(page.getByRole('timer')).toBeInViewport()
    const controls = page.locator('.secret')
    const rect = await controls.boundingBox()
    const front = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest('button')?.className,
      [rect!.x + rect!.width / 2, rect!.y + rect!.height / 2],
    )
    expect(front).toBe('secret')
    await expect(page.getByRole('button', { name: 'Guessed it!' })).toBeInViewport()
    await expect(page.locator('canvas')).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})
