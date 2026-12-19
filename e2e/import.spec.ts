import { expect, test, type Page } from '@playwright/test'
import { circle, expectStored, openApp, plan, planButton, rect, storedShapes } from './helpers'

const seed = plan(rect('old', 1, 1, 2, 2))
const file = (content: string | Buffer, name = 'plan.json') => ({
  name,
  mimeType: 'application/json',
  buffer: Buffer.isBuffer(content) ? content : Buffer.from(content),
})
const fileInput = (page: Page) => page.locator('input[type="file"]')

test('imports a valid plan through the menu and Undo restores the old one', async ({ page }) => {
  await openApp(page, { plan: seed })
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: 'Import JSON…' }).click(),
  ])
  await chooser.setFiles(file(JSON.stringify(plan(rect('a', 3, 2, 2, 2), circle('b', 8, 4, 1)))))

  await expect(page.getByRole('status').filter({ hasText: 'Imported 2 shapes' })).toBeVisible()
  await expectStored(page, [{ id: 'a' }, { id: 'b' }])

  await page.keyboard.press('Control+z')
  await expectStored(page, [{ id: 'old' }])
})

test('imports the valid shapes of a partly invalid file and reports the skipped ones', async ({ page }) => {
  await openApp(page, { plan: seed })
  const body = { version: 1, shapes: [rect('ok', 3, 2, 2, 2), { id: 'bad', type: 'blob' }] }
  await fileInput(page).setInputFiles(file(JSON.stringify(body)))
  await expect(page.getByRole('status').filter({ hasText: 'Imported 1 shape, 1 skipped' })).toBeVisible()
  await expectStored(page, [{ id: 'ok' }])
})

test('rejects a file that is not JSON, shows an error and leaves the plan alone', async ({ page }) => {
  await openApp(page, { plan: seed })
  await fileInput(page).setInputFiles(file('{ this is not json'))
  const alert = page.getByRole('alert')
  await expect(alert).toContainText('That file is not valid JSON')
  expect(await storedShapes(page)).toEqual(seed.shapes)
  await expect(planButton(page, 'Undo')).toBeDisabled()

  await alert.getByRole('button', { name: 'Dismiss' }).click()
  await expect(alert).toBeHidden()
})

test('rejects JSON that is not a Plano plan', async ({ page }) => {
  await openApp(page, { plan: seed })
  await fileInput(page).setInputFiles(file('{"hello": "world"}'))
  await expect(page.getByRole('alert')).toContainText('That file is not a Plano plan')
  expect(await storedShapes(page)).toEqual(seed.shapes)
})

test('rejects a plan with no usable shapes', async ({ page }) => {
  await openApp(page, { plan: seed })
  await fileInput(page).setInputFiles(file('{"version":1,"shapes":[]}'))
  await expect(page.getByRole('alert')).toContainText('That plan has no shapes')
  expect(await storedShapes(page)).toEqual(seed.shapes)
})

test('rejects a file larger than 2 MB', async ({ page }) => {
  await openApp(page, { plan: seed })
  await fileInput(page).setInputFiles(file(Buffer.alloc(2 * 1024 * 1024 + 1, 32)))
  await expect(page.getByRole('alert')).toContainText('That file is too large')
  expect(await storedShapes(page)).toEqual(seed.shapes)
})
