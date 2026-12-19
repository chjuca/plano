import { expect, test } from '@playwright/test'
import { ONBOARDING_KEY, openApp } from './helpers'

test('the tutorial shows on the first visit only', async ({ page }) => {
  await openApp(page, { tutorialSeen: false })
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { name: 'Welcome to Plano' })).toBeVisible()

  await dialog.getByRole('button', { name: 'Skip' }).click()
  await expect(dialog).toBeHidden()
  expect(await page.evaluate((k) => localStorage.getItem(k), ONBOARDING_KEY)).toBe('done')

  await page.reload()
  await expect(page.locator('.canvas canvas').first()).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('the tutorial walks through its four steps with Back and Next', async ({ page }) => {
  await openApp(page, { tutorialSeen: false })
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Back' })).toHaveCount(0)

  await dialog.getByRole('button', { name: 'Next' }).click()
  await expect(dialog.getByRole('heading', { name: 'Draw shapes' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Next' }).click()
  await expect(dialog.getByRole('heading', { name: 'Move around' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Next' }).click()
  await expect(dialog.getByRole('heading', { name: 'Edit and measure' })).toBeVisible()
  await expect(dialog.getByRole('img', { name: 'Step 4 of 4' })).toBeVisible()

  await dialog.getByRole('button', { name: 'Back' }).click()
  await expect(dialog.getByRole('heading', { name: 'Move around' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Next' }).click()
  await dialog.getByRole('button', { name: 'Get started' }).click()
  await expect(dialog).toBeHidden()
})

test('Help and the ? key reopen the tutorial at step 1; Escape closes it and returns focus', async ({ page }) => {
  await openApp(page)
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.keyboard.press('?')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Welcome to Plano' })).toBeVisible()
  // Editor shortcuts are inert while it is open.
  await page.keyboard.press('r')
  await expect(page.locator('.toolbar').getByRole('button', { name: 'Rectangle', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  const help = page.getByRole('button', { name: 'Help', exact: true })
  await help.focus()
  await page.keyboard.press('Enter')
  await expect(dialog.getByRole('heading', { name: 'Welcome to Plano' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(help).toBeFocused()
})
