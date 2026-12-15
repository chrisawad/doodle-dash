import { expect, test, type Page } from '@playwright/test'
import express from 'express'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'

const root = process.env.VITE_BASE_PATH || '/doodle-dash/'
test.skip(process.env.PAGES_TEST !== '1', 'Tests the deployed Pages format')
test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true })

// Each test gets a fresh origin, including its own HTTP and service worker caches.
// A successful but empty response reproduces the failure seen on Pages.
async function withSite(failure: 'assets' | 'index' | 'worker', run: (site: string, empty: string[]) => Promise<void>) {
  const app = express()
  const html = await readFile('dist/index.html')
  const empty: string[] = []
  app.use(root, (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const broken =
      failure === 'assets' ? /\.(js|css|woff2?|svg)$/.test(req.path)
        : req.path === (failure === 'index' ? '/index.html' : '/sw.js')
    if (broken) {
      empty.push(req.path)
      res.status(200).type(req.path.split('.').pop()!).end('')
    } else if (req.path === '/') {
      res.type('html').send(html)
    } else {
      next()
    }
  })
  app.use(root, express.static('dist'))
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Expected a loopback port')
    await run('http://127.0.0.1:' + address.port + root, empty)
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
}

async function startGame(page: Page) {
  const start = page.getByRole('button', { name: 'Start game', exact: true })
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(255, 249, 235)')
  await expect(start).toBeInViewport({ ratio: 1 })
  const logo = page.locator('.brand')
  await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await page.getByPlaceholder('Player 1').fill('Ada')
  await page.getByPlaceholder('Player 2').fill('Mika')
  await start.click()
  await page.getByRole('button', { name: 'I’m ready' }).click()
  await page.locator('.choices > button').first().click()
  await expect(page.locator('canvas')).toBeVisible()
}

test.describe('Fresh browser visit', () => {
  test.use({ serviceWorkers: 'block' })

  test('the website and recovery link work with empty scripts, styles, fonts and art', async ({ page }) => {
    await withSite('assets', async (site, empty) => {
      await page.goto(site)
      await expect(page.getByRole('button', { name: 'Start game', exact: true })).toBeInViewport()
      await page.goto(site + 'play.html?join=ABCDE')
      await expect(page).toHaveURL(site + '?join=ABCDE')
      await expect(page.locator('#room')).toHaveValue('ABCDE')
      await expect(page.getByRole('button', { name: 'Join game', exact: true })).toBeInViewport()
      await page.goto(site)
      await startGame(page)
      expect(empty).toEqual([])
    })
  })
})

test('an empty update script is repaired before a cold offline launch', async ({ page, context }) => {
  await withSite('worker', async (site, empty) => {
    await page.goto(site)
    await expect(page.getByRole('button', { name: 'Start game', exact: true })).toBeVisible()
    await page.waitForFunction(() =>
      navigator.serviceWorker.controller?.scriptURL.endsWith('/sw-recovery.js') &&
      navigator.serviceWorker.controller.state === 'activated')
    expect(empty).toContain('/sw.js')
    await expect(page.getByRole('dialog', { name: 'Update available' })).toHaveCount(0)
    await page.close()
    await context.setOffline(true)
    const launch = await context.newPage()
    const response = await launch.goto(site)
    expect(response?.fromServiceWorker()).toBe(true)
    await startGame(launch)
  })
})

test('an empty index during installation still allows offline game and invite launches', async ({
  page,
  context,
}) => {
  await withSite('index', async (site, empty) => {
    await page.goto(site)
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
    expect(empty).toContain('/index.html')
    await page.close()
    await context.setOffline(true)
    const launch = await context.newPage()
    for (const [query, action] of [
      ['?join=ABCDE', 'Join game'],
      ['?tv', 'Watch game'],
      ['', 'Start game'],
    ]) {
      const response = await launch.goto(site + query, { waitUntil: 'domcontentloaded' })
      expect(response?.fromServiceWorker()).toBe(true)
      await expect(launch.getByRole('button', { name: action, exact: true })).toBeInViewport()
      if (query.includes('join')) await expect(launch.locator('#room')).toHaveValue('ABCDE')
    }
    await startGame(launch)
  })
})
