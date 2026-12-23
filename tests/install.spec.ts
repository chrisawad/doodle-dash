import { test, expect, type Page } from '@playwright/test'

const install = (page: Page) => page.getByRole('button', { name: 'Install app', exact: true })

test('Install fits next to Cast on setup and opens help when no prompt is available', async ({ page }) => {
  await page.addInitScript(() => {
    window.addEventListener('beforeinstallprompt', event => event.stopImmediatePropagation())
  })
  await page.goto('./')
  await expect(install(page)).toHaveText('Install')
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  for (const width of [320, 360, 390, 431, 480, 551, 768, 1024, 1120, 1200, 1366]) {
    await page.setViewportSize({ width, height: 720 })
    const fits = await page.locator('.utility').evaluate(header => {
      const logo = document.querySelector('main > h1')!.getBoundingClientRect()
      const buttons = Array.from(header.querySelectorAll('button'), button => button.getBoundingClientRect())
      return buttons.length === 5 && buttons.every((rect, index) =>
        rect.left >= (index ? buttons[index - 1].right : 0) && rect.right <= document.documentElement.clientWidth &&
        rect.top === buttons[0].top && rect.height <= 46 &&
        (rect.bottom <= logo.top || rect.right <= logo.left || rect.left >= logo.right))
    })
    expect(fits, `Header at ${width}px`).toBe(true)
  }
  await install(page).click()
  const guide = page.getByRole('dialog', { name: 'Install app' })
  await expect(guide).toContainText('Add to Home Screen')
  if (await page.evaluate(() => window.isSecureContext)) {
    await expect(guide).toContainText('inside another app')
    await expect(guide).not.toContainText('HTTPS')
  } else {
    await expect(guide).toContainText('HTTPS')
  }
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByPlaceholder('Player 1').fill('Anna')
  await page.getByPlaceholder('Player 2').fill('Tyler')
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.getByRole('button', { name: 'I’m ready' })).toBeVisible()
  await expect(install(page)).toHaveCount(0)
})

test('Install invokes the native prompt and disappears on installation', async ({ page }) => {
  await page.goto('./')
  await expect(install(page)).toBeVisible()
  await page.evaluate(() => {
    window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), {
      prompt: async () => { window.dispatchEvent(new Event('appinstalled')) },
    }))
  })
  await install(page).click()
  await expect(install(page)).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('standalone launches hide Install', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.goto('./')
  await expect(page.getByRole('button', { name: 'Cast to TV' })).toBeVisible()
  await expect(install(page)).toHaveCount(0)
})

test('a browser tab suppresses Install only for this installed game', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'getInstalledRelatedApps', {
      value: async () => [{
        platform: 'webapp',
        url: new URL(location.search ? 'manifest.webmanifest' : '/other/manifest.webmanifest', location.href).href,
      }],
    })
  })
  await page.goto('./')
  await expect(install(page)).toBeVisible()
  await page.goto('./?installed')
  await expect(page.getByRole('button', { name: 'Cast to TV' })).toBeVisible()
  await expect(install(page)).toHaveCount(0)
})
