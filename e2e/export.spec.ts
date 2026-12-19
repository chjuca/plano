import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { chooseTool, circle, clickScreen, openApp, plan, rect, text, tool } from './helpers'

const exportButton = (page: Page) => page.getByRole('button', { name: 'Export', exact: true })
const item = (page: Page, name: string) => page.getByRole('menuitem', { name })

async function download(page: Page, itemName: string) {
  await exportButton(page).click()
  const [file] = await Promise.all([page.waitForEvent('download'), item(page, itemName).click()])
  return { name: file.suggestedFilename(), path: await file.path() }
}

const sample = plan(rect('r', 3, 2, 4, 3), circle('c', 10, 5, 2), text('t', 3, 6, '<b>&"x'))

test('the Export menu works with the keyboard', async ({ page }) => {
  await openApp(page, { plan: sample })
  const button = exportButton(page)
  await button.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menu')).toBeVisible()
  await expect(item(page, 'PNG image')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(item(page, 'SVG image')).toBeFocused()
  await page.keyboard.press('End')
  await expect(item(page, 'Import JSON…')).toBeFocused()
  await page.keyboard.press('Home')
  await expect(item(page, 'PNG image')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(item(page, 'Import JSON…')).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(button).toBeFocused()

  await page.keyboard.press('ArrowDown') // also opens it
  await expect(item(page, 'PNG image')).toBeFocused()
})

test('with an empty plan only Import is enabled; clicking outside closes the menu', async ({ page }) => {
  await openApp(page)
  await exportButton(page).click()
  for (const name of ['PNG image', 'SVG image', 'JSON file']) await expect(item(page, name)).toBeDisabled()
  await expect(item(page, 'Import JSON…')).toBeEnabled()
  await expect(item(page, 'Import JSON…')).toBeFocused()

  await clickScreen(page, 700, 400)
  await expect(page.getByRole('menu')).toBeHidden()
})

test('editor shortcuts are inert while the menu is open', async ({ page }) => {
  await openApp(page, { plan: sample })
  await exportButton(page).click()
  await page.keyboard.press('r')
  await expect(tool(page, 'Rectangle')).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Escape')
  await chooseTool(page, 'r')
  await expect(tool(page, 'Rectangle')).toHaveAttribute('aria-pressed', 'true')
})

test('exports the plan as JSON', async ({ page }) => {
  await openApp(page, { plan: sample })
  const file = await download(page, 'JSON file')
  expect(file.name).toMatch(/^plano-\d{4}-\d{2}-\d{2}\.json$/)
  expect(file.path).toBeTruthy()
  expect(JSON.parse(readFileSync(file.path, 'utf8'))).toEqual(sample)
})

test('exports an SVG with one element per shape and escaped text', async ({ page }) => {
  await openApp(page, { plan: sample })
  const file = await download(page, 'SVG image')
  expect(file.name).toMatch(/^plano-\d{4}-\d{2}-\d{2}\.svg$/)
  const svg = readFileSync(file.path, 'utf8')
  expect(svg.match(/data-type=/g)).toHaveLength(3)
  expect(svg).toContain('&lt;b&gt;&amp;&quot;x')
  expect(svg).not.toContain('<b>')
  expect(svg).not.toMatch(/<script/i)
})

test('exports a non-empty PNG', async ({ page }) => {
  await openApp(page, { plan: sample })
  const file = await download(page, 'PNG image')
  expect(file.name).toMatch(/^plano-\d{4}-\d{2}-\d{2}\.png$/)
  const bytes = readFileSync(file.path)
  expect(bytes.length).toBeGreaterThan(200)
  expect([...bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
})
