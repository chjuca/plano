import { expect, test } from '@playwright/test'
import { chooseTool, clickAt, dragAt, expectStored, openApp, tool } from './helpers'

test.beforeEach(async ({ page }) => {
  await openApp(page)
})

test('draws a rectangle snapped to the grid and returns to Select', async ({ page }) => {
  await chooseTool(page, 'r')
  await dragAt(page, { x: 3, y: 2 }, { x: 7, y: 5 })
  await expectStored(page, [{ type: 'rect', x: 3, y: 2, width: 4, height: 3 }])
  await expect(tool(page, 'Select')).toHaveAttribute('aria-pressed', 'true')
})

test('draws a polygon and closes it by clicking the first point', async ({ page }) => {
  await chooseTool(page, 'p')
  for (const [x, y] of [[3, 2], [7, 2], [7, 5], [3, 5]] as const) await clickAt(page, x, y)
  await clickAt(page, 3, 2)
  await expectStored(page, [
    { type: 'polygon', points: [{ x: 3, y: 2 }, { x: 7, y: 2 }, { x: 7, y: 5 }, { x: 3, y: 5 }] },
  ])
  await expect(tool(page, 'Select')).toHaveAttribute('aria-pressed', 'true')
})

test('draws a polygon and closes it with Enter', async ({ page }) => {
  await chooseTool(page, 'p')
  for (const [x, y] of [[3, 2], [8, 2], [5, 6]] as const) await clickAt(page, x, y)
  await page.keyboard.press('Enter')
  await expectStored(page, [{ type: 'polygon', points: [{ x: 3, y: 2 }, { x: 8, y: 2 }, { x: 5, y: 6 }] }])
})

test('draws a circle from its centre', async ({ page }) => {
  await chooseTool(page, 'c')
  await dragAt(page, { x: 5, y: 4 }, { x: 7, y: 4 })
  await expectStored(page, [{ type: 'circle', cx: 5, cy: 4, radius: 2 }])
})

test('draws a wall with its default thickness', async ({ page }) => {
  await chooseTool(page, 'w')
  for (const [x, y] of [[3, 3], [8, 3], [8, 6]] as const) await clickAt(page, x, y)
  await page.keyboard.press('Enter')
  await expectStored(page, [
    { type: 'wall', thickness: 0.2, points: [{ x: 3, y: 3 }, { x: 8, y: 3 }, { x: 8, y: 6 }] },
  ])
})

test('adds a label with the Text tool', async ({ page }) => {
  await chooseTool(page, 't')
  await clickAt(page, 4, 4)
  const input = page.getByLabel('Label text')
  await expect(input).toBeFocused()
  // Typing only edits the text: letters that are tool shortcuts must not switch tools.
  await page.keyboard.type('Kitchen r p')
  await page.keyboard.press('Enter')
  await expectStored(page, [{ type: 'text', x: 4, y: 4, text: 'Kitchen r p', size: 0.4 }])
  await expect(tool(page, 'Select')).toHaveAttribute('aria-pressed', 'true')
})

test('Escape cancels a label and an empty label creates nothing', async ({ page }) => {
  await chooseTool(page, 't')
  await clickAt(page, 4, 4)
  await page.keyboard.type('Draft')
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Label text')).toHaveCount(0)

  await clickAt(page, 5, 5)
  await page.keyboard.type('   ')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Label text')).toHaveCount(0)
  await expect(page.locator('.save-status')).toHaveText('Saved')
  expect(await page.evaluate(() => localStorage.getItem('plano:document:v1'))).toBeNull()
})
