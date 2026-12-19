import { expect, test } from '@playwright/test'
import { chooseTool, circle, dragAt, expectStoredCount, openApp, plan, planButton, rect } from './helpers'

test('undo and redo walk across several steps', async ({ page }) => {
  await openApp(page)
  await expect(planButton(page, 'Undo')).toBeDisabled()
  await chooseTool(page, 'r')
  await dragAt(page, { x: 3, y: 2 }, { x: 5, y: 4 })
  await chooseTool(page, 'r')
  await dragAt(page, { x: 6, y: 2 }, { x: 8, y: 4 })
  await expectStoredCount(page, 2)

  await page.keyboard.press('Control+z')
  await expectStoredCount(page, 1)
  await page.keyboard.press('Control+z')
  await expectStoredCount(page, 0)
  await expect(planButton(page, 'Undo')).toBeDisabled()
  await expect(planButton(page, 'Redo')).toBeEnabled()

  await page.keyboard.press('Control+Shift+z')
  await expectStoredCount(page, 1)
  await planButton(page, 'Redo').click()
  await expectStoredCount(page, 2)
  await expect(planButton(page, 'Redo')).toBeDisabled()
})

test('the plan survives a reload, with an empty history', async ({ page }) => {
  await openApp(page)
  await chooseTool(page, 'r')
  await dragAt(page, { x: 3, y: 2 }, { x: 6, y: 5 })
  await expectStoredCount(page, 1)
  await expect(page.locator('.save-status')).toHaveText('Saved')

  await page.reload()
  await expect(page.locator('.canvas canvas').first()).toBeVisible()
  await expect(planButton(page, 'Clear plan')).toBeEnabled()
  await expect(planButton(page, 'Undo')).toBeDisabled()
  await expectStoredCount(page, 1)
})

test('Clear plan asks first, empties the plan and can be undone', async ({ page }) => {
  await openApp(page, { plan: plan(rect('r', 3, 2, 2, 2), circle('c', 8, 4, 1)) })
  await planButton(page, 'Clear plan').click()
  const dialog = page.getByRole('alertdialog', { name: 'Clear the plan?' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()

  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await expectStoredCount(page, 2)

  await planButton(page, 'Clear plan').click()
  await dialog.getByRole('button', { name: 'Clear plan' }).click()
  await expect(dialog).toBeHidden()
  await expectStoredCount(page, 0)
  await expect(planButton(page, 'Clear plan')).toBeDisabled()

  await page.keyboard.press('Control+z')
  await expectStoredCount(page, 2)
})

test('the Clear dialog closes with Escape, keeps the plan and returns focus', async ({ page }) => {
  await openApp(page, { plan: plan(rect('r', 3, 2, 2, 2)) })
  const clear = planButton(page, 'Clear plan')
  await clear.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toBeVisible()

  // Tab stays inside the dialog.
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Clear plan' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(clear).toBeFocused()
  await expectStoredCount(page, 1)
})
