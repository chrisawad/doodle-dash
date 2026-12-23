import { test, expect, type Page } from '@playwright/test'
import { words as decks } from '../src/words.ts'
import { pictureFor } from '../src/pictures/index.ts'
import { musicState, observeMusic, renderJoin } from './music.ts'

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
test('top help explains points, the first-minute bonus and extra time', async ({ page }) => {
  await page.goto(root)
  await press(page, 'Scoring & rules · How to play')
  const dialog = page.getByRole('dialog', { name: 'How scoring works' })
  await expect(dialog.locator('dd')).toHaveText(['50 pts', '100 pts + bonus'])
  await expect(dialog).toContainText('first minute')
  await expect(dialog).toContainText('Guess after 70 seconds and earn 100')
  await press(page, 'Close')
  await expect(dialog).toBeHidden()
})

async function oneRound(page: Page) {
  await expect(page.locator('#rounds')).toHaveText('3')
  await press(page, 'Fewer rounds')
  await press(page, 'Fewer rounds')
  await page.locator('label[for=hard]').click()
  await expect(page.locator('#hard')).toBeChecked()
}
async function tvScreen(page: Page, beforeOpen?: (screen: Page) => Promise<void>) {
  await press(page, 'Cast to TV')
  const link = page.getByRole('link', { name: 'Open TV view' })
  await expect(link).toBeVisible()
  const screen = await page
    .context()
    .browser()!
    .newPage({ viewport: { width: 1366, height: 768 } })
  await prepare(screen)
  await beforeOpen?.(screen)
  const tvUrl = new URL((await link.getAttribute('href'))!)
  expect(tvUrl.pathname).toBe(root)
  await screen.goto(tvUrl.href)
  await expect(screen.getByText('Ready to watch')).toBeVisible()
  await press(page, 'Close')
  return screen
}
async function pick(page: Page, kids = true) {
  await press(page, 'I’m ready')
  const options = page.locator(kids ? '.pick-word' : '.choices > button')
  await expect(options).toHaveCount(3)
  if (!kids) await expect(page.locator('.kid-choice, .speak-word, .see-word')).toHaveCount(0)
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

async function mockSpeech(page: Page) {
  await page.addInitScript(() => {
    const calls: string[] = []
    // Leave speech in progress until the game explicitly cancels it.
    const synth = Object.assign(new EventTarget(), {
      speaking: false,
      getVoices: () => [{ name: 'Test voice', lang: 'en-US', localService: true, default: true }],
      speak(utterance: SpeechSynthesisUtterance) {
        this.speaking = true
        calls.push(utterance.text)
      },
      cancel() {
        this.speaking = false
        calls.push('[cancel]')
      },
    })
    Object.defineProperties(window, {
      speechCalls: { value: calls },
      speechSynthesis: { value: synth },
      SpeechSynthesisUtterance: {
        value: class extends EventTarget {
          text: string
          constructor(text = '') {
            super()
            this.text = text
          }
        },
      },
    })
  })
}

const speechCalls = (page: Page) =>
  page.evaluate(() => (window as typeof window & { speechCalls: string[] }).speechCalls)

test('Kids mode starts on and remembers an opt-out across reloads and game modes', async ({ page }) => {
  await page.goto(root)
  const kids = page.getByRole('switch', { name: 'Kids mode' })
  await expect(kids).toBeChecked()
  await page.locator('label[for=kids]').tap()
  await expect(kids).not.toBeChecked()
  await page.reload()
  await expect(kids).not.toBeChecked()
  await page.getByText('2–8 phones').click()
  await expect(kids).not.toBeChecked()
  await page.locator('label[for=kids]').tap()
  await page.reload()
  await expect(kids).toBeChecked()
})

test('Kids mode belongs to the device and lets the artist hear and preview the original words privately', async ({
  page,
  browser,
  baseURL,
}) => {
  await mockSpeech(page)
  await page.goto(root)
  await page.getByText('2–8 phones').click()
  await page.getByPlaceholder('Enter your name').fill('Ana')
  await expect(page.locator('#easy')).toBeChecked()
  await expect(page.locator('#kids')).toBeChecked()
  await page.locator('label[for=medium]').click()
  await expect(page.locator('#medium')).toBeChecked()
  await expect(page.locator('#kids')).toBeChecked()
  await press(page, 'Create room')
  const code = await page.locator('.room-code').innerText()
  const tv = await tvScreen(page, mockSpeech)
  const guest = await browser.newPage({ baseURL })
  try {
    await prepare(guest)
    await mockSpeech(guest)
    await guest.goto(root + '?join=' + code)
    await expect(guest.locator('#kids')).toBeChecked()
    await guest.locator('label[for=kids]').click()
    await expect(guest.locator('#kids')).not.toBeChecked()
    await guest.getByPlaceholder('Enter your name').fill('Ben')
    await press(guest, 'Join game')
    for (const view of [page, guest, tv]) {
      await expect(view.locator('.round-tag')).toContainText(/medium/i)
    }
    await press(page, 'I’m ready')
    const choices = page.locator('.choices .kid-choice')
    await expect(choices).toHaveCount(3)
    const words = await choices.locator('.pick-word .word-label').allTextContents()
    expect(new Set(words).size).toBe(3)
    for (const [i, word] of words.entries()) {
      const row = choices.nth(i)
      expect(decks.medium).toContain(word)
      const image = row.locator('.see-word')
      await expect(image).toHaveAccessibleName('See ' + word)
      await expect(image.locator('img')).toHaveCount(0)
      await expect(image.locator('svg')).toBeVisible()
      await expect(row.locator('.speak-word')).toHaveAccessibleName('Hear ' + word)
    }
    const choice = choices.nth(1)
    await expect(page.locator('.choices a')).toHaveCount(0)
    await choice.locator('.see-word').tap()
    const modal = page.getByRole('dialog', { name: words[1] })
    await expect(modal).toBeVisible()
    await modal.locator('.word-picture').evaluate((img: HTMLImageElement) => img.decode())
    await press(page, 'Close')
    await expect(choices.locator('.thumbnail')).toHaveCount(1)
    await expect(choice.locator('.thumbnail')).toHaveAttribute('src', pictureFor(words[1]))
    await expect(choices.locator('.word-label')).toHaveText(words)
    expect((await speechCalls(page)).filter((event) => event !== '[cancel]')).toEqual([])
    const hear = choice.getByRole('button', { name: 'Hear ' + words[1], exact: true })
    await hear.tap()
    await expect.poll(async () => (await speechCalls(page)).at(-1)).toBe(words[1])
    await press(page, 'Mute sound')
    await expect(hear).toBeDisabled()
    await expect.poll(async () => (await speechCalls(page)).at(-1)).toBe('[cancel]')
    await press(page, 'Turn sound on')
    await hear.tap()
    await expect.poll(async () => (await speechCalls(page)).filter((v) => v === words[1])).toHaveLength(2)
    const calls = await speechCalls(page)
    expect(calls.filter((event) => event !== '[cancel]')).toEqual([words[1], words[1]])
    expect(calls.slice(calls.indexOf(words[1]) + 1, calls.lastIndexOf(words[1]))).toContain('[cancel]')
    await expect(choices).toHaveCount(3)
    await expect(page.getByRole('timer')).toHaveCount(0)
    for (const viewer of [guest, tv]) {
      await expect(viewer.getByText('Ana is picking a word…')).toBeVisible()
      await expect(viewer.locator('.choices, .speak-word, .see-word')).toHaveCount(0)
    }
    await choice.locator('.pick-word').tap()
    await expect(page.getByRole('timer')).toBeVisible()
    expect((await speechCalls(page)).slice(calls.length)).toContain('[cancel]')
    await expect(page.locator('.kids-row .thumbnail')).toHaveCount(0)
    await press(page, 'See ' + words[1])
    await expect(modal).toBeVisible()
    await press(page, 'Close')
    await expect(page.locator('.kids-row .thumbnail')).toHaveAttribute('src', pictureFor(words[1]))
    await expect(page.locator('.secret')).toContainText(words[1])
    for (const viewer of [guest, tv]) {
      await expect(viewer.getByText('Ana is drawing')).toBeVisible()
      await expect(viewer.locator('.secret, .speak-word, .see-word')).toHaveCount(0)
      expect((await speechCalls(viewer)).filter((event) => event !== '[cancel]')).toEqual([])
    }
    await guest.locator('#guess').fill(words[1])
    await press(guest, 'Send guess')
    await expect(page.getByText('Ben guessed it!')).toBeVisible()
    await press(guest, 'Next turn')
    await expect(guest.locator('#kids')).not.toBeChecked()
    await pick(guest, false)
    await expect(page.locator('.kid-choice, .speak-word, .see-word')).toHaveCount(0)
  } finally {
    await Promise.all([guest.close(), tv.close()])
  }
})

test('Kids mode preserves hard difficulty and works on a small phone without speech synthesis', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'speechSynthesis')
    Reflect.deleteProperty(window, 'SpeechSynthesisUtterance')
  })
  await page.goto(root)
  expect(await page.evaluate(() => typeof window.speechSynthesis)).toBe('undefined')
  await expect(page.locator('#kids')).toBeChecked()
  await page.getByPlaceholder('Player 1').fill('Ada')
  await page.getByPlaceholder('Player 2').fill('Sam')
  await expect(page.locator('#easy')).toBeChecked()
  await page.locator('label[for=hard]').tap()
  for (const checked of [false, true]) {
    await page.locator('label[for=kids]').tap()
    await expect(page.locator('#kids')).toBeChecked({ checked })
    await expect(page.locator('#hard')).toBeChecked()
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await press(page, 'Start game')
  await expect(page.locator('.round-tag')).toContainText(/hard/i)
  await press(page, 'I’m ready')
  const picks = page.locator('.kid-choice .pick-word')
  await expect(picks).toHaveCount(3)
  await expect(page.locator('.speak-word:enabled')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const word = await picks.last().locator('.word-label').innerText()
  expect(decks.hard).toContain(word)
  await page.context().setOffline(true)
  await expect(page.locator('.see-word .thumbnail')).toHaveCount(0)
  await page.locator('.see-word').last().tap()
  const preview = page.getByRole('dialog', { name: word })
  await expect(preview).toBeVisible()
  const image = preview.locator('.word-picture')
  expect(await image.getAttribute('src')).toBe(pictureFor(word))
  await image.evaluate((img: HTMLImageElement) => img.decode())
  await press(page, 'Close')
  await expect(page.getByRole('timer')).toHaveCount(0)
  await expect(page.locator('button.see-word')).toHaveCount(3)
  await expect(page.locator('.see-word .thumbnail')).toHaveCount(1)
  await picks.last().tap()
  await expect(page.locator('.secret')).toHaveText('Show word')
  await expect(page.locator('.speak-word, .see-word')).toHaveCount(0)
  await press(page, 'Show word')
  await expect(page.locator('.secret')).toContainText(word)
  await press(page, 'See ' + word)
  await expect(preview).toBeVisible()
  await press(page, 'Close')
  await expect(page.getByRole('timer')).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await draw(page)
  await press(page, 'Guessed it!')
  await expect(page.getByText('Sam guessed it!')).toBeVisible()
})

for (const [difficulty, pack] of Object.entries(decks)) {
  test('every ' + difficulty + ' prompt has a decodable offline illustration', async ({ page }) => {
    test.setTimeout(60_000)
    expect(pictureFor('__proto__')).toBe('')
    expect(pictureFor('not a prompt')).toBe('')
    const urls = pack.map(pictureFor)
    expect(urls.every((url) => url.startsWith('data:image/svg+xml'))).toBe(true)
    await page.context().setOffline(true)
    await page.evaluate(async (sources) => {
      for (let i = 0; i < sources.length; i += 16) {
        await Promise.all(sources.slice(i, i + 16).map(async src => {
          const img = new Image()
          img.src = src
          await img.decode()
        }))
      }
    }, urls)
  })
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

test('Just for fun shares ink with the TV, keeps prompts private and makes the timer optional', async ({
  page,
}) => {
  await page.goto(root)
  await page.locator('label[for=fun]').click()
  await expect(page.getByPlaceholder('Player 1')).toBeHidden()
  await expect(page.getByPlaceholder('Player 2')).toBeHidden()
  await expect(page.locator('#timed')).not.toBeChecked()
  await expect(page.locator('#rounds, #seconds')).toHaveCount(0)
  const tv = await tvScreen(page)
  try {
    await press(page, 'Start game')
    for (const [action, title] of [['Guessed it!', 'Guessed it!'], ['Reveal word', 'Word revealed!']]) {
      await expect(page.getByText('Who’s drawing next?')).toBeVisible()
      await press(page, 'I’m ready')
      const choices = page.locator('.pick-word')
      await expect(choices).toHaveCount(3)
      const words = await choices.allTextContents()
      await expect(tv.getByText('Choosing a secret word…')).toBeVisible()
      await expect(page.locator('.art-replay')).toHaveCount(0)
      await expect(tv.locator('.art-replay')).toHaveCount(action === 'Guessed it!' ? 0 : 1)
      for (const word of words) await expect(tv.getByText(word, { exact: true })).toHaveCount(0)
      await choices.first().click()
      await expect(tv.locator('canvas')).toBeVisible()
      await expect.poll(() => marked(tv)).toBe(false)
      await draw(page)
      await expect.poll(() => marked(tv)).toBe(true)
      await expect(tv.locator('.secret, .word, .tv-invite')).toHaveCount(0)
      await expect(tv.getByText(words[0], { exact: true })).toHaveCount(0)
      for (const view of [page, tv]) await expect(view.getByRole('timer')).toHaveCount(0)
      await press(page, action)
      for (const view of [page, tv]) {
        await expect(view.locator('.result h2')).toHaveText(title)
        await expect(view.locator('.word')).toHaveText(words[0])
        await expect(view.locator('.scores')).toHaveCount(0)
      }
      await press(page, action === 'Guessed it!' ? 'Next turn' : 'Back to setup')
    }
  } finally {
    await tv.close()
  }

  await page.locator('label[for=fun]').click()
  await page.locator('label[for=timed]').click()
  await page.locator('#seconds').fill('150')
  await press(page, 'Start game')
  await pick(page)
  await expect(page.getByRole('timer')).toHaveText(/^2:[0-3]\d$/)
  await page.clock.install()
  await page.clock.fastForward(151_000)
  await expect(page.getByText('Time’s up!')).toBeVisible()
  await expect(page.locator('.scores')).toHaveCount(0)
})

test('one seamless offline music loop spans both turns, fades at the end and starts fresh on replay', async ({ page }) => {
  await observeMusic(page)
  await page.goto(root)
  await page.getByPlaceholder('Player 1').fill('June')
  await page.getByPlaceholder('Player 2').fill('Kai')
  await oneRound(page)
  await page.context().setOffline(true)
  expect(await musicState(page)).toEqual([])
  await press(page, 'Start game')
  const first = { active: true, duration: 76.8, offset: 0 }
  await expect.poll(() => musicState(page)).toEqual([first])
  const seam = await renderJoin(page)
  expect(seam.before).toBeGreaterThan(.0005)
  expect(seam.after).toBeGreaterThan(.0005)
  expect(seam.jump).toBeLessThan(.001)
  for (const next of ['Next turn', 'Final scores']) {
    await pick(page)
    await press(page, 'Guessed it!')
    expect(await musicState(page)).toEqual([first])
    await press(page, next)
  }
  const stopped = { ...first, active: false }
  await expect.poll(() => musicState(page)).toEqual([stopped])
  await press(page, 'Play again')
  await expect.poll(() => musicState(page)).toEqual([stopped, first])
  await press(page, 'Leave game')
  await page.getByRole('dialog').getByText('Leave game', { exact: true }).click()
  await expect.poll(() => musicState(page)).toEqual([stopped, stopped])
})

test('music remembers an opt-out, resumes after backgrounding and respects master mute', async ({ page }) => {
  await observeMusic(page)
  await page.goto(root)
  const music = page.getByRole('switch', { name: 'Background music' })
  await press(page, 'Settings')
  await expect(music).toBeChecked()
  await music.uncheck()
  await page.reload()
  await press(page, 'Settings')
  await expect(music).not.toBeChecked()
  await press(page, 'Close')
  await page.getByPlaceholder('Player 1').fill('June')
  await page.getByPlaceholder('Player 2').fill('Kai')
  await press(page, 'Start game')
  await pick(page)
  expect(await musicState(page)).toEqual([])
  await press(page, 'Settings')
  await music.check()
  await press(page, 'Close')
  const active = async () => (await musicState(page)).map(track => track.active)
  await expect.poll(active).toEqual([true])
  const visibility = (hidden: boolean) => page.evaluate(value => {
    Object.defineProperty(document, 'hidden', { value, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  await visibility(true)
  await expect.poll(active).toEqual([false])
  await visibility(false)
  await expect.poll(active).toEqual([false, true])
  expect((await musicState(page))[1].offset).toBeGreaterThan(0)
  await press(page, 'Mute sound')
  await expect.poll(active).toEqual([false, false])
  await press(page, 'Turn sound on')
  await expect.poll(active).toEqual([false, false, true])
  await press(page, 'Settings')
  await expect(music).toBeChecked()
  await music.uncheck()
  await expect.poll(active).toEqual([false, false, false])
  await press(page, 'Close')
  await expect(page.getByRole('button', { name: 'Mute sound' })).toBeVisible()
})

test('replay speed defaults to 8× and stays saved on this device', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto(root)
  await press(page, 'Settings')
  const dialog = page.getByRole('dialog', { name: 'Settings' })
  await expect(dialog.locator('input[name="replay-speed"]')).toHaveCount(5)
  await expect(dialog.locator('#replay-8')).toBeChecked()
  for (const speed of [1, 2, 4, 8, 16]) {
    await expect(dialog.locator(`label[for="replay-${speed}"]`)).toBeInViewport({ ratio: 1 })
  }
  for (const [width, height] of [[320, 568], [568, 320]]) {
    await page.setViewportSize({ width, height })
    const rows = await dialog.locator('.replay-choice label').evaluateAll(labels =>
      new Set(labels.map(label => label.getBoundingClientRect().top)).size,
    )
    expect(rows).toBe(1)
    await expect(dialog.locator('.replay-scope')).toBeInViewport({ ratio: 1 })
  }
  await expect(dialog.locator('.replay-example strong')).toHaveText('7.5s replay')
  await dialog.locator('label[for=replay-16]').click()
  await expect(dialog.locator('.replay-example strong')).toHaveText('3.75s replay')
  await page.reload()
  await press(page, 'Settings')
  await expect(dialog.locator('#replay-16')).toBeChecked()
})

test('a waiting player can change the 8× loop on their phone and TV until the next word is picked', async ({
  page: host,
  browser,
  baseURL,
}) => {
  await host.emulateMedia({ reducedMotion: 'reduce' })
  await host.goto(root)
  await host.getByText('2–8 phones').click()
  await host.getByPlaceholder('Enter your name').fill('Ana')
  await press(host, 'Create room')
  const code = await host.locator('.room-code').innerText()
  // Pages uses the host's clock. The Node server owns its own clock, so
  // check reduced-motion playback on both viewers in that configuration.
  const tv = await tvScreen(host, (screen) =>
    pages ? screen.clock.install() : screen.emulateMedia({ reducedMotion: 'reduce' }),
  )
  const guest = await browser.newPage({ baseURL })
  const replay = (view: Page) => view.locator('.art-replay canvas')
  // Check the end of draw()'s red line, not just the first dot.
  const complete = (view: Page) => replay(view).evaluate((canvas: HTMLCanvasElement) => {
    const [r, g, b] = canvas.getContext('2d')!.getImageData(canvas.width * 0.7, canvas.height * 0.6, 1, 1).data
    return r > 220 && g < 100 && b < 100
  })
  try {
    await prepare(guest)
    await guest.goto(root + '?join=' + code)
    await guest.getByPlaceholder('Enter your name').fill('Ben')
    await press(guest, 'Join game')
    const start = Date.now()
    if (pages) await host.clock.setFixedTime(new Date(start))
    await pick(host)
    await draw(host)
    await expect.poll(() => marked(tv)).toBe(true)
    if (pages) await host.clock.setFixedTime(new Date(start + 24_000))
    await press(host, 'Guessed it!')
    await expect(tv.locator('.result')).toBeVisible()
    if (pages) await tv.clock.pauseAt(new Date(Date.now() + 2000))
    await press(guest, 'Next turn')
    for (const view of [host, tv]) await expect(replay(view)).toBeVisible()
    await expect(guest.locator('.art-replay')).toHaveCount(0)
    expect(await complete(host)).toBe(true)
    await expect(host.getByText('Last drawing', { exact: true })).toBeVisible()
    // A 24-second turn runs for three seconds at 8×, then holds for 1.2 seconds.
    if (pages) {
      await expect(tv.getByText('8× replay', { exact: true })).toBeVisible()
      await tv.clock.runFor(2500)
      expect(await marked(tv)).toBe(true)
      expect(await complete(tv)).toBe(false)
      await tv.clock.runFor(800)
    }
    expect(await complete(tv)).toBe(true)

    await press(guest, 'I’m ready')
    const choices = guest.locator('.pick-word')
    await expect(choices).toHaveCount(3)
    const words = await choices.allTextContents()
    await expect(guest.locator('.art-replay')).toHaveCount(0)
    await expect(host.locator('.choose .art-replay')).toBeVisible()
    await expect(tv.locator('.replay-board .art-replay')).toBeVisible()
    for (const [width, height] of [[320, 568], [640, 360], [844, 390], [390, 844]]) {
      await host.setViewportSize({ width, height })
      await expect(replay(host)).toBeInViewport({ ratio: 1 })
      await expect(host.locator('.scores')).toBeInViewport({ ratio: 1 })
    }
    if (pages) await tv.clock.runFor(400)
    for (const view of [host, tv]) {
      await expect(replay(view)).toBeVisible()
      expect(await complete(view)).toBe(true)
      for (const word of words) await expect(view.getByText(word, { exact: true })).toHaveCount(0)
    }
    if (pages) {
      await tv.clock.runFor(1300)
      expect(await marked(tv)).toBe(true)
      expect(await complete(tv)).toBe(false)
      expect(await complete(host)).toBe(true)
      await tv.clock.runFor(2500)
      expect(await complete(tv)).toBe(true)
    }

    // No turn change. Only the phone that opened this TV controls its replay.
    await host.emulateMedia({ reducedMotion: 'no-preference' })
    await press(host, 'Settings')
    await host.locator('label[for=replay-4]').click()
    await press(host, 'Close')
    await expect(host.getByText('4× replay', { exact: true })).toBeVisible()
    if (pages) {
      await expect(tv.getByText('4× replay', { exact: true })).toBeVisible()
      expect(await complete(tv)).toBe(false)
      await tv.clock.runFor(5500)
      expect(await complete(tv)).toBe(false)
      await tv.clock.runFor(800)
      expect(await complete(tv)).toBe(true)
      await tv.clock.resume()
    }
    await press(guest, 'Settings')
    await expect(guest.locator('#replay-8')).toBeChecked()
    await press(guest, 'Close')
    await choices.first().click()
    for (const view of [host, guest, tv]) {
      await expect(view.getByRole('timer')).toBeVisible()
      await expect(view.locator('.art-replay')).toHaveCount(0)
      expect(await marked(view)).toBe(false)
    }
  } finally {
    await Promise.all([guest.close(), tv.close()])
  }
})

test('two phones sync with TV, resume, and credit both spoken and typed guesses', async ({
  page,
  browser,
}) => {
  await page.goto(root)
  await page.getByText('2–8 phones').click()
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

type CastProbe = Window & {
  tv: {
    policy: string
    picker?: 'reject' | 'hang'
    select?: () => void
    connected: boolean
    noReply: boolean
    blockNext: boolean
    blocked: boolean
    notes: number[][]
    music?: boolean
    replies: number
    restored: boolean
    ink: number
    stops: number
  }
}

async function mockCastSession(page: Page) {
  await page.addInitScript(() => {
    if (!('PresentationRequest' in window)) Object.assign(window, { PresentationRequest: class {} })
  })
  await page.route('https://www.gstatic.com/cv/js/sender/v1/cast_sender.js*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
        const tv = window.tv = {
          connected: false, blockNext: false, blocked: false, notes: [],
          replies: 0, restored: false, ink: 0, stops: 0
        }
        let frame = '', sessionId = 0
        const listeners = new Set()
        const session = {
          getSessionId() { return 'test-' + sessionId },
          addMessageListener(ns, fn) { listeners.add(fn) },
          removeMessageListener(ns, fn) { listeners.delete(fn) },
          async sendMessage(ns, data) {
            if (data.type === 'part') {
              frame = (data.start ? '' : frame) + data.data
              if (!data.end) return
              data = JSON.parse(frame)
            }
            if (data.type === 'getDisplayStatus' && !tv.noReply) {
              const reply = JSON.stringify({ type: 'displayStatus', requestId: data.requestId })
              for (const fn of listeners) {
                tv.replies++
                fn(ns, reply)
              }
            }
            if (data.type === 'sound' && data.notes.length) tv.notes.push(data.notes)
            if (data.type === 'publish') tv.music = data.music
            if (data.type === 'music') tv.music = data.enabled
            if (data.type === 'ink') tv.ink++
            if (data.type === 'publish' && data.game?.phase === 'drawing') {
              if (tv.blockNext) {
                tv.blockNext = false
                tv.blocked = true
                return new Promise(() => {})
              }
              if (data.game.word === '' && data.strokes.length === 1 &&
                  data.strokes[0].points.length > 2) tv.restored = true
            }
          }
        }
        const context = {
          setOptions(options) { tv.policy = options.autoJoinPolicy },
          addEventListener(_, listener) { this.listener = listener },
          async requestSession() {
            if (tv.picker === 'reject') throw 'invalid_parameter'
            if (tv.picker === 'hang') await new Promise(resolve => tv.select = resolve)
            tv.connected = true
            sessionId++
          },
          getCurrentSession() { return tv.connected ? session : null },
          endCurrentSession() { tv.stops++; throw new Error('Stale Cast session') }
        }
        window.cast = { framework: { CastContext: { getInstance: () => context },
          CastContextEventType: { SESSION_STATE_CHANGED: 'sessionstatechanged' } } }
        window.chrome ??= {}
        window.chrome.cast = {
          AutoJoinPolicy: { PAGE_SCOPED: 'test-page', TAB_AND_ORIGIN_SCOPED: 'test-tab' }, media: {},
          requestSessionById(id) {
            if (id !== 'test-1' || sessionId) return
            sessionId = 1
            tv.connected = true
            context.listener({sessionState: 'SESSION_RESUMED'})
          }
        }
        window.__onGCastApiAvailable(true)
      `,
    }),
  )
}

async function openDrawingCast(page: Page) {
  test.skip(!pages, 'Direct Cast uses the Pages receiver.')
  await mockCastSession(page)
  await page.goto(root)
  await page.getByPlaceholder('Player 1').fill('Rey')
  await page.getByPlaceholder('Player 2').fill('Sky')
  await press(page, 'Start game')
  await pick(page)
  await draw(page)
  await press(page, 'Cast to TV')
  test.skip(await page.getByText(/Open the TV view in desktop Chrome/).isVisible(), 'No Cast ID in this build.')
  await expect(page.getByRole('button', { name: 'Choose Chromecast' })).toBeEnabled()
  await savedDrawing(page, 'local')
}

async function failPicker(page: Page, mode: 'reject' | 'hang') {
  await page.evaluate((mode) => {
    const { tv } = window as unknown as CastProbe
    tv.picker = mode
  }, mode)
  await press(page, 'Choose Chromecast')
  const reset = page.getByRole('button', { name: 'Reset Cast', exact: true })
  if (mode === 'hang') {
    await expect(reset).toBeHidden()
    await page.clock.fastForward(6100)
  }
  await expect(reset).toBeVisible()
}

for (const mode of ['reject', 'hang'] as const) {
  const problem = mode === 'reject' ? 'repeated picker rejection' : 'a stuck picker'
  test(`Reset Cast keeps the drawing after ${problem}`, async ({ page }) => {
    if (mode === 'hang') await page.clock.install()
    await openDrawingCast(page)
    await failPicker(page, mode)
    if (mode === 'reject') {
      await expect(page.getByRole('dialog').getByRole('alert')).toContainText('already be open')
      await press(page, 'Try again')
      await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Attempt 2')
      await expect(page.getByRole('button', { name: 'Reset Cast' })).toBeVisible()
    }
    const tvCode = await page.getByRole('dialog').locator('.room-code').innerText()
    await Promise.all([page.waitForEvent('domcontentloaded'), press(page, 'Reset Cast')])
    await expect(page.getByRole('dialog', { name: 'Cast to TV' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Choose Chromecast' })).toBeEnabled()
    await expect(page.getByRole('dialog').locator('.room-code')).toHaveText(tvCode)
    expect(await page.evaluate(() => (window as unknown as CastProbe).tv.policy)).toBe('test-page')
    await expect.poll(() => marked(page)).toBe(true)
    await press(page, 'Choose Chromecast')
    await expect(page.getByRole('button', { name: 'TV connected' })).toBeVisible()
    await expect.poll(() => page.evaluate(() => (window as unknown as CastProbe).tv.restored)).toBe(true)
  })
}

test('Reset Cast before play restores setup options and reopens the dialog only once', async ({ page }) => {
  test.skip(!pages, 'Direct Cast uses the Pages receiver.')
  await mockCastSession(page)
  await page.goto(root)
  await page.locator('label[for=create]').click()
  await page.locator('label[for=public]').click()
  await oneRound(page)
  await page.locator('#seconds').fill('123')
  await press(page, 'Cast to TV')
  test.skip(await page.getByText(/Open the TV view in desktop Chrome/).isVisible(), 'No Cast ID in this build.')
  await expect(page.getByRole('button', { name: 'Choose Chromecast' })).toBeEnabled()
  await failPicker(page, 'reject')
  await Promise.all([page.waitForEvent('domcontentloaded'), press(page, 'Reset Cast')])
  await expect(page.getByRole('button', { name: 'Choose Chromecast' })).toBeEnabled()
  await press(page, 'Close')
  await expect(page.locator('#public')).toBeChecked()
  await expect(page.locator('#hard')).toBeChecked()
  await expect(page.locator('#rounds')).toHaveText('1')
  await expect(page.locator('#seconds')).toHaveValue('123')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Start game' })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('a slow picker can still finish after Reset Cast appears', async ({ page }) => {
  await page.clock.install()
  await openDrawingCast(page)
  await failPicker(page, 'hang')
  await page.evaluate(() => (window as unknown as CastProbe).tv.select!())
  await expect(page.getByRole('button', { name: 'TV connected' })).toBeVisible()
  await expect.poll(() => marked(page)).toBe(true)
})

test('blocked session storage leaves the game open and Cast retryable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', {
      get() { throw new DOMException('Blocked', 'SecurityError') },
    })
  })
  await openDrawingCast(page)
  await failPicker(page, 'reject')
  await press(page, 'Reset Cast')
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText(/your game/i)
  await page.evaluate(() => {
    const { tv } = window as unknown as CastProbe
    delete tv.picker
  })
  await press(page, 'Try again')
  await expect(page.getByRole('button', { name: 'TV connected' })).toBeVisible()
  await expect.poll(() => marked(page)).toBe(true)
})

test('a saved Cast session restores after reload and releases an unresponsive TV', async ({ page }) => {
  await openDrawingCast(page)
  await press(page, 'Choose Chromecast')
  await expect(page.getByRole('button', { name: 'TV connected' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'TV connected' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as unknown as CastProbe).tv.restored)).toBe(true)
  await page.evaluate(() => {
    const { tv } = window as unknown as CastProbe
    tv.noReply = true
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByRole('button', { name: 'Cast to TV' })).toBeVisible({ timeout: 10_000 })
  await press(page, 'Cast to TV')
  await expect(page.getByRole('button', { name: 'Choose Chromecast' })).toBeEnabled()
  expect(await page.evaluate(() => sessionStorage.getItem('dd-cast'))).toBeNull()
})

test('a guest casting moves both phones’ game sounds to TV and recovers the board after sleep', async ({
  page: host,
  browser,
  baseURL,
}) => {
  test.skip(!pages, 'Direct Cast uses the Pages receiver.')
  test.setTimeout(60_000)
  const guest = await browser.newPage({ baseURL })
  const phones = [host, guest]
  const notes = (page: Page) =>
    page.evaluate(() => (window as typeof window & { tones: number[] }).tones)
  const cast = () => guest.evaluate(() => (window as unknown as CastProbe).tv)
  const packets = async () => (await cast()).notes
  try {
    await prepare(guest)
    for (const phone of phones) {
      await mockSpeech(phone)
      await observeMusic(phone)
      await phone.addInitScript(() => {
        const tones: number[] = []
        Object.assign(window, { tones })
        const start = OscillatorNode.prototype.start
        OscillatorNode.prototype.start = function (when) {
          tones.push(this.frequency.value)
          start.call(this, when)
        }
      })
    }
    await mockCastSession(guest)
    await host.goto(root)
    await host.getByText('2–8 phones').click()
    await host.getByPlaceholder('Enter your name').fill('Ana')
    await press(host, 'Create room')
    await guest.goto(root + '?join=' + (await host.locator('.room-code').innerText()))
    await guest.getByPlaceholder('Enter your name').fill('Ben')
    await expect(guest.locator('#kids')).toBeChecked()
    await press(guest, 'Join game')
    await expect(guest.getByText('Ana is picking a word…')).toBeVisible()
    const hostMusic = async () => (await musicState(host)).some(track => track.active)
    await expect.poll(hostMusic).toBe(true)
    expect(await musicState(guest)).toEqual([])
    await press(guest, 'Cast to TV')
    const dialog = guest.getByRole('dialog', { name: 'Cast to TV' })
    await expect(dialog).toBeVisible()
    test.skip(await dialog.getByText(/Open the TV view in desktop Chrome/).isVisible(), 'No Cast ID in this build.')
    await press(guest, 'Choose Chromecast')
    await expect(dialog).toBeHidden()

    await expect.poll(hostMusic).toBe(false)
    await expect.poll(async () => (await cast()).music).toBe(true)
    await press(guest, 'Settings')
    const music = guest.getByRole('switch', { name: 'Background music' })
    await music.uncheck()
    await expect.poll(async () => (await cast()).music).toBe(false)
    await music.check()
    await expect.poll(async () => (await cast()).music).toBe(true)
    await press(guest, 'Close')
    expect(await musicState(guest)).toEqual([])
    await pick(host)
    await press(host, 'Guessed it!')
    const firstTurn = [[440, 660], [523, 660, 784, 1047]]
    await expect.poll(packets).toEqual(firstTurn)
    await press(guest, 'Next turn')
    await press(guest, 'I’m ready')
    const word = await guest.locator('.word-label').first().innerText()
    await guest.locator('.speak-word').first().click()
    await expect.poll(() => speechCalls(guest)).toEqual([word])
    expect(await speechCalls(host)).toEqual([])
    expect(await packets()).toEqual(firstTurn)
    await guest.evaluate(() => {
      ;(window as unknown as CastProbe).tv.blockNext = true
    })
    await guest.locator('.pick-word').first().click()
    const castNotes = [...firstTurn, [440, 660]]
    await expect.poll(packets).toEqual(castNotes)
    for (const phone of phones) expect(await notes(phone)).toEqual([])

    // The SDK never resolves the original drawing send. Wake must bypass that
    // backlog, check the same receiver, and replace its board from local ink.
    await expect.poll(async () => (await cast()).blocked).toBe(true)
    await draw(guest)
    await expect.poll(() => marked(host)).toBe(true)
    const before = await cast()
    expect(before.restored).toBe(false)
    await guest.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })))
    await expect.poll(async () => (await cast()).replies).toBeGreaterThan(before.replies)
    await expect.poll(async () => (await cast()).restored).toBe(true)
    const ink = (await cast()).ink
    await press(guest, 'Drawing area')
    await expect.poll(async () => (await cast()).ink).toBeGreaterThan(ink)

    // A TV may disconnect during sleep without sending SESSION_ENDED.
    await guest.evaluate(() => {
      ;(window as unknown as CastProbe).tv.connected = false
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await press(guest, 'Cast to TV')
    await press(guest, 'Choose Chromecast')
    await expect(dialog).toBeHidden()
    await press(guest, 'TV connected')
    await press(guest, 'Stop casting')
    await expect(guest.getByRole('button', { name: 'Choose Chromecast' })).toBeVisible()
    expect((await cast()).stops).toBe(1)
    await press(guest, 'Close')
    await expect.poll(hostMusic).toBe(true)
    await press(guest, 'Guessed it!')
    for (const phone of phones) await expect.poll(() => notes(phone)).toEqual([523, 660, 784, 1047])
    expect(await packets()).toEqual(castNotes)
  } finally {
    await guest.close()
  }
})

test('a remote player leaving ends the private TV session before another game can start', async ({
  page,
  browser,
}) => {
  await page.goto(root)
  await page.getByText('2–8 phones').click()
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

// Chromium can discard a tab without running pagehide. Simulate that only
// after the periodic save has captured the drawing, without a fixed sleep.
async function savedDrawing(page: Page, owner: 'host' | 'local') {
  await page.waitForFunction((owner) => {
    const backup = JSON.parse(localStorage.getItem('doodle-dash-recovery:' + location.pathname) || '{}')
    return backup[owner]?.strokes?.length > 0
  }, owner)
}

async function expectCleanStart(page: Page) {
  await expect(page.getByRole('button', { name: 'Start game', exact: true })).toBeVisible()
  expect(
    await page.evaluate(() => localStorage.getItem('doodle-dash-recovery:' + location.pathname)),
  ).toBeNull()
  await expect(page.getByRole('button', { name: 'Leave game' })).toHaveCount(0)
}

test('private seats and ink survive a network drop and both phones reopening the game', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(60_000)
  const phone = { baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
  const hostPhone = await browser.newContext(phone)
  const guestPhone = await browser.newContext(phone)
  try {
    const host = await hostPhone.newPage()
    const guest = await guestPhone.newPage()
    await Promise.all([prepare(host), prepare(guest)])
    await host.goto(root)
    await host.getByText('2–8 phones').click()
    await host.getByPlaceholder('Enter your name').fill('Rae')
    await oneRound(host)
    await press(host, 'Create room')
    const code = await host.locator('.room-code').innerText()
    // Exercise the invite button without touching the computer's clipboard.
    await host.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await press(host, 'Copy invite link')
    const invite = await host.locator('.url').innerText()
    expect(invite).toBe(new URL(root + '?join=' + code, host.url()).href)
    await guest.goto(invite)
    await guest.getByPlaceholder('Enter your name').fill('Lee')
    await press(guest, 'Join game')
    await expect(guest.getByText('Rae is picking a word…')).toBeVisible()
    const word = await pick(host)
    await expect(guest.locator('#guess')).toBeVisible()
    await guestPhone.setOffline(true)
    await expect(guest.getByText(/Reconnecting/)).toBeVisible()
    await draw(host)
    await guestPhone.setOffline(false)
    await expect.poll(() => marked(guest), { timeout: 15_000 }).toBe(true)
    if (pages) await savedDrawing(host, 'host')

    // Both tabs really close. The retained contexts supply independent
    // persistent storage, but neither new tab inherits sessionStorage.
    await Promise.all([host.close(), guest.close()])
    const artist = await hostPhone.newPage()
    const guesser = await guestPhone.newPage()
    await artist.goto(root)
    await expect(artist.locator('.secret')).toHaveText(word, { timeout: 15_000 })
    await guesser.goto(invite)
    await expect(guesser.getByText('Rae is drawing')).toBeVisible({ timeout: 15_000 })
    await expect(guesser.locator('.secret,.choices')).toHaveCount(0)
    for (const view of [artist, guesser]) {
      await expect(view.locator('.scores li > span')).toHaveText(['Rae', 'Lee'])
      await expect.poll(() => marked(view)).toBe(true)
    }
    await press(artist, 'Undo')
    await expect.poll(() => marked(guesser)).toBe(false)
    await draw(artist)
    await expect.poll(() => marked(guesser)).toBe(true)
    await guesser.locator('#guess').fill(word)
    await press(guesser, 'Send guess')
    await expect(artist.getByText('Lee guessed it!')).toBeVisible()
    const leePoints = Number(await artist.locator('.scores em').last().innerText())
    expect(leePoints).toBeGreaterThan(100)
    await press(guesser, 'Next turn')
    const answer = await pick(guesser)
    await draw(guesser)
    await expect.poll(() => marked(artist)).toBe(true)
    await artist.locator('#guess').fill(answer)
    await press(artist, 'Send guess')
    await expect(guesser.getByText('Rae guessed it!')).toBeVisible()
    const raePoints = Number(await guesser.locator('.scores em').first().innerText())
    expect(raePoints).toBeGreaterThan(100)
    await press(artist, 'Final scores')
    for (const view of [artist, guesser]) {
      await expect(view.getByText('Final scores')).toBeVisible()
      await expect(view.locator('.scores b')).toHaveText([raePoints + 50 + ' pts', leePoints + 50 + ' pts'])
    }
    await press(guesser, 'Leave game')
    await expect(artist.getByText('The other player left the game.')).toBeVisible()
    for (const view of [artist, guesser]) {
      await view.reload()
      await expectCleanStart(view)
    }
  } finally {
    await Promise.all([hostPhone.close(), guestPhone.close()])
  }
})

test('offline pass and play restores a closed tab and forgets a game after leaving', async ({
  context,
  page,
}) => {
  await page.goto(root)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  await page.getByPlaceholder('Player 1').fill('Rae')
  await page.getByPlaceholder('Player 2').fill('Lee')
  await press(page, 'Start game')
  const word = await pick(page)
  await draw(page)
  await savedDrawing(page, 'local')
  await page.close()
  const restored = await context.newPage()
  const response = await restored.goto(root)
  expect(response?.fromServiceWorker()).toBe(true)
  await expect(restored.locator('.secret')).toHaveText('Show word')
  await expect.poll(() => marked(restored)).toBe(true)
  await press(restored, 'Show word')
  await expect(restored.locator('.secret')).toHaveText(word)
  await press(restored, 'Guessed it!')
  await expect(restored.getByText('Lee guessed it!')).toBeVisible()
  await press(restored, 'Next turn')
  await expect(restored.getByText('Pass to Lee')).toBeVisible()
  await expect(restored.locator('.scores b').first()).toHaveText('50 pts')
  await press(restored, 'Leave game')
  await restored.getByRole('dialog').getByText('Leave game', { exact: true }).click()
  await expectCleanStart(restored)
  await restored.close()
  const fresh = await context.newPage()
  await fresh.goto(root)
  await expectCleanStart(fresh)
})

test('a pinch and an interrupted stroke leave touch drawing usable through handoff', async ({ page }) => {
  await page.goto(root)
  await page.getByPlaceholder('Player 1').fill('Alex')
  await page.getByPlaceholder('Player 2').fill('Sam')
  await press(page, 'Start game')
  await pick(page)

  const session = await page.context().newCDPSession(page)
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel',
    ...touchPoints: { id: number; x: number; y: number }[]
  ) => session.send('Input.dispatchTouchEvent', { type, touchPoints })

  // Start outside the canvas, which already suppresses browser gestures.
  const row = (await page.locator('.game-row').boundingBox())!
  const fingers = (distance: number) =>
    [-1, 1].map((side, id) => ({
      id,
      x: row.x + row.width / 2 + side * distance,
      y: row.y + row.height / 2,
    }))
  await touch('touchStart', ...fingers(28))
  for (const distance of [45, 65, 85, 105, 125, 145]) await touch('touchMove', ...fingers(distance))
  await touch('touchEnd')

  const canvas = page.locator('canvas')
  const board = (await canvas.boundingBox())!
  await touch('touchStart', { id: 1, x: board.x + 30, y: board.y + 30 })
  await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled()
  // Simulate a system interruption that never delivers the end of the stroke to React.
  await page.evaluate(() => {
    for (const type of ['pointercancel', 'lostpointercapture']) {
      window.addEventListener(type, (event) => event.stopImmediatePropagation(), { capture: true, once: true })
    }
  })
  await touch('touchCancel')
  expect(await page.evaluate(() => visualViewport!.scale)).toBeCloseTo(1)

  async function drawByTouch() {
    await press(page, 'Red')
    const { x, y, width, height } = (await canvas.boundingBox())!
    const point = (fraction: number) => ({ id: 2, x: x + width * fraction, y: y + height / 2 })
    await touch('touchStart', point(0.2))
    await touch('touchMove', point(0.8))
    await touch('touchEnd')
    await expect.poll(() => marked(page)).toBe(true)
    await press(page, 'Undo')
    await expect.poll(() => marked(page)).toBe(false)
  }
  await drawByTouch()
  await press(page, 'Guessed it!')
  await press(page, 'Next turn')
  await pick(page)
  await drawByTouch()
})

test('selecting Brown leaves the eraser, paints the swatch color and supports undo', async ({ page }) => {
  await page.goto(root)
  await page.locator('label[for=fun]').click()
  await page.locator('label[for=timed]').click()
  await press(page, 'Start game')
  await pick(page)
  const colors = page.getByRole('group', { name: 'Ink color' })
  const eraser = page.getByRole('button', { name: 'Eraser' })
  const brown = colors.getByRole('button', { name: 'Brown', exact: true })
  const swatch = await brown.locator('span').evaluate((el) => getComputedStyle(el).backgroundColor)
  const pixel = () => page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const [r, g, b] = canvas.getContext('2d')!.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  })
  await eraser.click()
  await expect(eraser).toHaveAttribute('aria-pressed', 'true')
  await expect(colors.getByRole('button', { pressed: true })).toHaveCount(0)
  await brown.click()
  await expect(eraser).toHaveAttribute('aria-pressed', 'false')
  await expect(colors.getByRole('button', { pressed: true })).toHaveAccessibleName('Brown')
  await press(page, 'Drawing area')
  await expect.poll(pixel).toBe(swatch)
  await press(page, 'Undo')
  await expect.poll(pixel).toBe('rgb(255, 255, 255)')
  await draw(page)
  await expect(colors.getByRole('button', { pressed: true })).toHaveAccessibleName('Red')
})

test('phones and desktop keep two rows of eight colors, canvas and controls within reach', async ({
  page,
}) => {
  await page.goto(root)
  await page.getByPlaceholder('Player 1').fill('Alex')
  await page.getByPlaceholder('Player 2').fill('Sam')
  await press(page, 'Start game')
  await pick(page)
  const colors = page.getByRole('group', { name: 'Ink color' }).getByRole('button')
  await expect(colors).toHaveCount(16)
  for (const [width, height] of [
    [844, 390],
    [568, 320],
    [640, 360],
    [932, 430],
    [1366, 768],
    [320, 640],
    [320, 568],
    [360, 740],
    [390, 844],
    [412, 915],
  ]) {
    await page.setViewportSize({ width, height })
    const rows = await colors.evaluateAll((buttons) => {
      const grid = new Map<number, Set<number>>()
      for (const button of buttons) {
        const { x, y } = button.getBoundingClientRect()
        if (!grid.has(y)) grid.set(y, new Set())
        grid.get(y)!.add(x)
      }
      return [...grid.values()].map((row) => row.size)
    })
    expect(rows, `${width}×${height}`).toEqual([8, 8])
    if (height >= 740 && width < 500) {
      const logo = (await page.locator('main > h1 .brand').boundingBox())!
      const controls = (await page.locator('.utility').boundingBox())!
      const board = (await page.locator('.game-row').boundingBox())!
      expect(logo.width).toBeGreaterThanOrEqual(width >= 390 ? 275 : 165)
      expect(logo.y).toBeGreaterThanOrEqual(controls.y + controls.height)
      expect(logo.y + logo.height).toBeLessThanOrEqual(board.y)
    }
    await expect(page.getByRole('toolbar', { name: 'Drawing tools' })).toBeInViewport({ ratio: 0.95 })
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

test('landscape drawing starts on the right and remembers a mid-turn switch without losing ink', async ({
  page,
}) => {
  const dialog = page.getByRole('dialog', { name: 'Settings' })
  const canvas = page.locator('canvas')
  const toolbar = page.getByRole('toolbar', { name: 'Drawing tools' })
  async function expectLayout(width: number, height: number, side: 'right' | 'left' | 'stacked') {
    await page.setViewportSize({ width, height })
    await expect(canvas).toBeInViewport()
    await expect(toolbar).toBeInViewport()
    const board = (await canvas.boundingBox())!
    const tools = (await toolbar.boundingBox())!
    if (side === 'right') expect(board.x).toBeGreaterThan(tools.x + tools.width)
    else if (side === 'left') expect(tools.x).toBeGreaterThan(board.x + board.width)
    else expect(tools.y).toBeGreaterThan(board.y + board.height)
  }

  await page.goto(root)
  await press(page, 'Settings')
  await expect(dialog.getByRole('radio', { name: 'Right' })).toBeChecked()
  await press(page, 'Close')
  await page.getByPlaceholder('Player 1').fill('Alex')
  await page.getByPlaceholder('Player 2').fill('Sam')
  await press(page, 'Start game')
  await pick(page)
  await expectLayout(1024, 768, 'right')
  await expectLayout(844, 390, 'right')
  await draw(page)
  await press(page, 'Settings')
  await dialog.locator('label').filter({ hasText: 'Left' }).click()
  await expect(dialog.getByRole('radio', { name: 'Left' })).toBeChecked()
  await press(page, 'Close')
  await expectLayout(844, 390, 'left')
  await expect.poll(() => marked(page)).toBe(true)
  await savedDrawing(page, 'local')
  await page.reload()
  await expectLayout(1024, 768, 'left')
  await expectLayout(390, 844, 'stacked')
  await expectLayout(844, 390, 'left')
  await expect.poll(() => marked(page)).toBe(true)
})
