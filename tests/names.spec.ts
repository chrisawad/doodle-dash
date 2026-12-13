import { expect, test } from '@playwright/test'

const root = process.env.PAGES_TEST === '1' ? process.env.VITE_BASE_PATH || '/doodle-dash/' : '/'

test('setup remembers both local players, a private name and a separate public nickname', async ({ page }) => {
  await page.goto(root)
  const first = page.getByPlaceholder('Player 1')
  const second = page.getByPlaceholder('Player 2')
  const privateName = page.getByPlaceholder('Enter your name')
  const nickname = page.getByPlaceholder('Enter a nickname')
  await first.fill('Ari')
  await second.fill('Jo')
  await page.locator('label[for=fun]').click()
  await expect(first).toBeHidden()
  await page.locator('label[for=create]').click()
  await expect(privateName).toHaveValue('')
  await privateName.fill('Ada')
  await page.locator('label[for=public]').click()
  await expect(nickname).toHaveValue('')
  await nickname.fill('Fox')

  await page.reload()
  await expect(first).toHaveValue('Ari')
  await expect(second).toHaveValue('Jo')
  await second.clear()
  await page.locator('label[for=create]').click()
  await expect(privateName).toHaveValue('Ada')
  await page.locator('label[for=public]').click()
  await expect(nickname).toHaveValue('Fox')
  await page.goto(root + '?join=ABCDE')
  await expect(privateName).toHaveValue('Ada')
  await page.goto(root)
  await expect(first).toHaveValue('Ari')
  await expect(second).toHaveValue('')
})

test('players can still enter names and play when storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage blocked', 'SecurityError')
      },
    })
  })
  await page.goto(root)
  await page.getByPlaceholder('Player 1').fill('Lee')
  await page.getByPlaceholder('Player 2').fill('Mia')
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.getByText('Pass to Lee')).toBeVisible()
})
