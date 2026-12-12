import { expect, test } from '@playwright/test'

const root = process.env.PAGES_TEST ? process.env.VITE_BASE_PATH || '/doodle-dash/' : '/'

test('install manifest points to working, correctly sized icons', async ({ page, request }) => {
  await page.goto(root)
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  const response = await request.get(href!)
  expect(response.ok()).toBe(true)
  const manifest = await response.json()
  expect(manifest).toMatchObject({
    name: 'Doodle Dash',
    start_url: root,
    scope: root,
    display: 'standalone',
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
