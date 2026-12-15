import { expect, test } from '@playwright/test'
import express from 'express'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const root = process.env.PAGES_TEST ? process.env.VITE_BASE_PATH || '/doodle-dash/' : '/'

test('install colors match the page background and the icons have the right sizes', async ({ page, request }) => {
  await page.goto(root)
  const paper = '#fff9eb'
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(255, 249, 235)')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', paper)
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  const response = await request.get(href!)
  expect(response.ok()).toBe(true)
  const manifest = await response.json()
  expect(manifest).toMatchObject({
    name: 'Doodle Dash',
    start_url: root,
    scope: root,
    display: 'standalone',
    background_color: paper,
    theme_color: paper,
    icons: expect.arrayContaining([
      expect.objectContaining({ sizes: '192x192' }),
      expect.objectContaining({ sizes: '512x512' }),
      expect.objectContaining({ purpose: 'maskable' }),
    ]),
  })
  for (const icon of manifest.icons) {
    const image = await request.get(icon.src)
    expect(image.headers()['content-type']).toContain('image/png')
    const png = await image.body()
    // PNG's IHDR chunk stores the width and height as big-endian uint32s.
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icon.sizes)
  }
})

test('offline launches keep deep links and can start pass and play', async ({ page, context }) => {
  await page.goto(root)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await context.setOffline(true)
  for (const [path, action] of [
    [root + '?tv', 'Watch game'],
    [root + '?join=ABCDE', 'Join game'],
    [root, 'Start game'],
  ]) {
    const response = await page.goto(path, { waitUntil: 'domcontentloaded' })
    expect(response?.fromServiceWorker()).toBe(true)
    await expect(page.getByRole('button', { name: action, exact: true })).toBeVisible()
  }
  await page.getByPlaceholder('Player 1').fill('Ada')
  await page.getByPlaceholder('Player 2').fill('Mika')
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.locator('#root')).toContainText('Ada')
  await page.reload()
  await expect(page.locator('#root')).toContainText('Ada')
})

test('a Pages update waits for the game to end and reloads once when accepted', async ({ page }) => {
  test.skip(process.env.PAGES_TEST !== '1', 'Uses the production Pages service worker')

  // Isolate the worker on a fresh origin. Serve both releases from the same
  // build so neither the preview server nor the on-disk deployment changes.
  const { html, worker, second, nextWorker } = await releases()
  let updated = false
  const app = express()
  app.get([root, root + 'index.html'], (_, res) => {
    res
      .set('Cache-Control', 'no-store')
      .type('html')
      .send(updated ? second : html)
  })
  app.get(root + 'sw.js', (_, res) => {
    res.set('Cache-Control', 'no-store').type('js').send(updated ? nextWorker : worker)
  })
  app.use(root, express.static('dist'))
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Expected a loopback port')
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const prompt = page.getByRole('dialog', { name: 'Update available' })
    let loads = 0
    page.on('load', () => loads++)
    await page.goto('http://127.0.0.1:' + address.port + root)
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
    await expect(prompt).toHaveCount(0)
    await expect(button('Update now')).toHaveCount(0)
    const sibling = await page.context().newPage()
    await sibling.goto(page.url())
    await sibling.getByRole('button', { name: 'How to play' }).click()
    const otherPrompt = sibling.getByRole('dialog', { name: 'Update available' })
    await page.getByPlaceholder('Player 1').fill('Ada')
    await page.getByPlaceholder('Player 2').fill('Mika')
    await button('Start game').click()
    await button('I’m ready').click()
    const choice = page.locator('.choices button').first()
    const word = await choice.innerText()
    await choice.click()
    await expect(page.getByRole('timer')).toBeVisible()

    updated = true
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready
      await registration.update()
    })
    await page.waitForFunction(async () => (await navigator.serviceWorker.ready).waiting?.state === 'installed')
    await expect(prompt).toHaveCount(0)
    await expect(otherPrompt).toHaveCount(0)
    await sibling.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(otherPrompt).toBeVisible()
    await sibling.keyboard.press('Escape')
    await expect(otherPrompt).toHaveCount(0)
    await sibling.getByPlaceholder('Player 1').fill('Jo')
    await button('Show word').click()
    await expect(page.locator('.secret')).toHaveText(word)
    await expect(page.getByRole('timer')).toBeVisible()
    await button('Leave game').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Leave game', exact: true }).click()
    await expect(prompt).toBeVisible()
    await button('Later').click()
    await expect(prompt).toHaveCount(0)
    await expect(button('Update now')).toBeVisible()
    await expect(page.locator('body[data-release]')).toHaveCount(0)
    expect(loads).toBe(1)

    await page.evaluate(() => {
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        () => sessionStorage.setItem('test-controller-changed', 'yes'),
        { once: true },
      )
    })
    await Promise.all([page.waitForEvent('load'), button('Update now').click()])
    await expect(page.locator('body')).toHaveAttribute('data-release', 'second')
    await expect(button('Start game')).toBeVisible()
    expect(
      await page.evaluate(async () => {
        const registration = await navigator.serviceWorker.ready
        return (
          sessionStorage.getItem('test-controller-changed') === 'yes' &&
          registration.active === navigator.serviceWorker.controller &&
          !registration.waiting
        )
      }),
    ).toBe(true)
    await expect(prompt).toHaveCount(0)
    await expect(button('Update now')).toHaveCount(0)
    expect(loads).toBe(2)
    await expect(sibling.getByPlaceholder('Player 1')).toHaveValue('Jo')
    await expect(otherPrompt).toHaveCount(0)
    await expect(sibling.getByRole('button', { name: 'Update now' })).toBeVisible()
    // Another tab already activated the release. This tab should be able
    // to accept it without a network connection or another controllerchange.
    await page.context().setOffline(true)
    await Promise.all([sibling.waitForEvent('load'), sibling.getByRole('button', { name: 'Update now' }).click()])
    await expect(sibling.locator('body')).toHaveAttribute('data-release', 'second')
    await expect(sibling.getByRole('button', { name: 'Start game' })).toBeVisible()
    await sibling.close()
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
})

// Build a second integrity-checked document without changing files on disk.
async function releases() {
  const html = await readFile('dist/index.html', 'utf8')
  const worker = await readFile('dist/sw.js', 'utf8')
  const original = /data-build="([^"]+)"/.exec(html)![1]
  const second = html.replace(original, 'second').replace('<body>', '<body data-release="second">')
  const integrity = (text: string) => 'sha256-' + createHash('sha256').update(text).digest('base64')
  const nextWorker = worker.replace(original, 'second').replace(integrity(html), integrity(second))
  return { html, worker, second, nextWorker }
}

test('empty workers and unverified pages cannot replace a working offline game', async ({ page }) => {
  test.skip(process.env.PAGES_TEST !== '1', 'Uses the production Pages service worker')
  const { html, worker, second, nextWorker } = await releases()
  let script = worker
  let served = html
  const app = express()
  app.get([root, root + 'index.html', root + 'play.html'], (_, res) => {
    res.set('Cache-Control', 'no-store').type('html').send(served)
  })
  app.get(root + 'sw.js', (_, res) => {
    res.set('Cache-Control', 'no-store').type('js').send(script)
  })
  app.use(root, express.static('dist'))
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Expected a loopback port')
    const prompt = page.getByRole('dialog', { name: 'Update available' })
    const check = () => page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready
      await registration.update()
      const worker = registration.installing
      if (!worker) return registration.waiting?.state
      return new Promise<string>((resolve) => {
        worker.addEventListener('statechange', () => {
          if (worker.state !== 'installing') resolve(worker.state)
        })
      })
    })

    await page.goto('http://127.0.0.1:' + address.port + root)
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
    await page.getByPlaceholder('Player 1').fill('Parker')
    // Pages can return an empty script with a valid JavaScript MIME type.
    script = ''
    expect(await check()).toBe('installed')
    await expect(prompt).toHaveCount(0)

    // The new worker is genuine but every copy of the game is stale or empty.
    script = nextWorker
    expect(await check()).toBe('redundant')
    served = ''
    expect(await check()).toBe('redundant')
    await expect(prompt).toHaveCount(0)
    await page.reload()
    await expect(page.getByPlaceholder('Player 1')).toHaveValue('Parker')

    // Simulate Android resuming a tab that missed controllerchange.
    await page.evaluate(() => {
      navigator.serviceWorker.addEventListener('controllerchange', event => event.stopImmediatePropagation(), true)
    })
    served = second
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await expect(prompt).toBeVisible({ timeout: 12_000 })
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Update now' }).click()])
    await expect(page.locator('body')).toHaveAttribute('data-release', 'second')
    await expect(page.getByPlaceholder('Player 1')).toHaveValue('Parker')
    await expect(prompt).toHaveCount(0)
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
})
