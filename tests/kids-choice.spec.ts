import { expect, test, type Page } from '@playwright/test'
import { createGame } from '../src/game.ts'

const pages = process.env.PAGES_TEST === '1'
const root = pages ? process.env.VITE_BASE_PATH || '/doodle-dash/' : '/'
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
test.use(phone)
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const kids = (page: Page) => page.getByRole('switch', { name: 'Kids mode' })

test('changing Kids mode while choosing keeps the words, cancels speech and hides picture clues', async ({ page }) => {
  await page.addInitScript(() => {
    // Keep the utterance in progress until the game explicitly cancels it.
    Object.defineProperties(window, {
      SpeechSynthesisUtterance: { value: class {} },
      speechSynthesis: {
        value: {
          speaking: false,
          getVoices: () => [],
          speak() { this.speaking = true },
          cancel() { this.speaking = false },
        },
      },
    })
  })
  await page.goto(root)
  await page.getByPlaceholder('Player 1').fill('River')
  await page.getByPlaceholder('Player 2').fill('Sky')
  await press(page, 'Start game')
  await press(page, 'I’m ready')
  await expect(page.locator('.word-label')).toHaveCount(3)
  const words = await page.locator('.word-label').allTextContents()
  const toggle = kids(page)
  await expect(toggle).toBeChecked()
  await press(page, 'See ' + words[1])
  await press(page, 'Close')
  await expect(page.locator('.thumbnail')).toHaveCount(1)
  await press(page, 'Hear ' + words[1])
  expect(await page.evaluate(() => speechSynthesis.speaking)).toBe(true)
  await toggle.press('Space')
  await expect(toggle).not.toBeChecked()
  await expect(toggle).toBeFocused()
  await expect.poll(() => page.evaluate(() => speechSynthesis.speaking)).toBe(false)
  await expect(page.locator('.choices > button')).toHaveText(words)
  await expect(page.locator('.thumbnail, .see-word, .speak-word')).toHaveCount(0)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.locator('label[for=kids]').tap()
  await expect(page.locator('.word-label')).toHaveText(words)
  await expect(page.locator('.thumbnail, .word-picture')).toHaveCount(0)
  await expect(page.locator('.speak-word')).toHaveCount(3)
  await expect(page.locator('.see-word')).toHaveCount(3)
  await expect(page.getByRole('timer')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.locator('.pick-word').nth(1).tap()
  await press(page, 'Show word')
  await expect(page.locator('.secret')).toHaveText(words[1])
  await expect(page.getByRole('timer')).toBeVisible()
})

for (const hand of [
  ['synchronized swimming', 'raining cats and dogs', 'photosynthesis'],
  ['wildlife photographer', 'lightning in a bottle', 'archaeological dig'],
]) {
  test('long prompts and picture controls fit on a small phone with ' + hand[0], async ({ page }) => {
    const game = createGame(['Ava', 'Finn'], 'hard')
    game.phase = 'choose'
    game.choices = hand
    await page.addInitScript(game => {
      sessionStorage.setItem('dd-local', JSON.stringify({ game, strokes: [] }))
    }, game)
    await page.goto(root)
    await expect(page.locator('.word-label')).toHaveText(game.choices)
    await page.evaluate(() => document.fonts.ready)
    await page.context().setOffline(true)
    for (const [width, height] of [[320, 568], [568, 320]]) {
      await page.setViewportSize({ width, height })
      const choices = page.locator('.kids-choices')
      await expect(choices).toBeInViewport({ ratio: 1 })
      expect(await choices.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
      await expect(choices.locator('.see-word, .speak-word')).toHaveCount(6)
    }
    await press(page, 'See ' + hand[1])
    await page.locator('.word-picture').evaluate((img: HTMLImageElement) => img.decode())
    await press(page, 'Close')
    await page.locator('.pick-word').first().click()
    await press(page, 'Show word')
    await expect(page.locator('.secret')).toHaveText(game.choices[0])
    await expect(page.getByRole('button', { name: 'Guessed it!' })).toBeInViewport({ ratio: 1 })
  })
}

test('only the artist sees the word switch and its setting stays local', async ({ page: host, browser, baseURL }) => {
  const guest = await browser.newPage({ ...phone, baseURL })
  const tv = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  try {
    if (pages) {
      const { peerRelay } = await import('./peer.test.ts')
      await Promise.all([host, guest, tv].map((view) => peerRelay(view.context())))
    }
    await host.goto(root)
    await host.getByText('2–8 phones').click()
    await host.getByPlaceholder('Enter your name').fill('Ana')
    await press(host, 'Create room')
    const code = await host.locator('.room-code').innerText()
    await press(host, 'Cast to TV')
    await tv.goto((await host.getByRole('link', { name: 'Open TV view' }).getAttribute('href'))!)
    await expect(tv.getByText('Ready to watch')).toBeVisible()
    await press(host, 'Close')
    await guest.goto(root + '?join=' + code)
    await guest.getByPlaceholder('Enter your name').fill('Sam')
    await press(guest, 'Join game')
    await press(host, 'I’m ready')
    await expect(host.locator('.word-label')).toHaveCount(3)
    const words = await host.locator('.word-label').allTextContents()
    await kids(host).tap()
    await expect(host.locator('.choices > button')).toHaveText(words)
    expect(await host.evaluate(() => localStorage.getItem('dd-kids'))).toBe('off')
    for (const viewer of [guest, tv]) {
      await expect(viewer.getByText('Ana is picking a word…')).toBeVisible()
      await expect(viewer.locator('#kids, .choices, .see-word, .speak-word')).toHaveCount(0)
      for (const word of words) await expect(viewer.getByText(word, { exact: true })).toHaveCount(0)
    }
    await host.locator('.choices > button').last().click()
    await expect(host.locator('.secret')).toHaveText(words[2])
    await expect(host.locator('.see-word, .speak-word')).toHaveCount(0)
    await press(host, 'Guessed it!')
    await press(host, 'Next turn')
    await expect(kids(guest)).toBeChecked()
    await press(guest, 'I’m ready')
    await expect(guest.locator('.pick-word')).toHaveCount(3)
    await expect(kids(guest)).toBeChecked()
    await expect(kids(host)).toHaveCount(0)
  } finally {
    await Promise.all([guest.close(), tv.close()])
  }
})
