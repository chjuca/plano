import { expect, type Locator, type Page } from '@playwright/test'
import { DEFAULT_VIEWPORT } from '../src/viewport'

export const PLAN_KEY = 'plano:document:v1'
export const ONBOARDING_KEY = 'plano:onboarding:v1'

export interface Pt {
  x: number
  y: number
}

export const rect = (id: string, x: number, y: number, width: number, height: number) =>
  ({ id, type: 'rect', x, y, width, height }) as const
export const circle = (id: string, cx: number, cy: number, radius: number) =>
  ({ id, type: 'circle', cx, cy, radius }) as const
export const text = (id: string, x: number, y: number, label: string) =>
  ({ id, type: 'text', x, y, text: label, size: 0.4 }) as const
export const polygon = (id: string, points: Pt[]) => ({ id, type: 'polygon', points }) as const
export const plan = (...shapes: object[]) => ({ version: 1, shapes })

/**
 * Opens the app. The plan (and the "tutorial seen" flag) are seeded into localStorage before the
 * app loads, once per tab, so a later reload keeps whatever the app saved.
 */
export async function openApp(page: Page, options: { plan?: object; tutorialSeen?: boolean } = {}): Promise<void> {
  const entries: [string, string][] = []
  if (options.tutorialSeen !== false) entries.push([ONBOARDING_KEY, 'done'])
  if (options.plan) entries.push([PLAN_KEY, JSON.stringify(options.plan)])
  await page.addInitScript((seed: [string, string][]) => {
    if (sessionStorage.getItem('__seeded')) return
    sessionStorage.setItem('__seeded', '1')
    for (const [key, value] of seed) localStorage.setItem(key, value)
  }, entries)
  await page.goto('./')
  await expect(page.locator('.canvas canvas').first()).toBeVisible()
}

/** Screen pixel of a world point (meters) at the default viewport. */
export function at(x: number, y: number): Pt {
  return { x: x * DEFAULT_VIEWPORT.scale + DEFAULT_VIEWPORT.offsetX, y: y * DEFAULT_VIEWPORT.scale + DEFAULT_VIEWPORT.offsetY }
}

/**
 * Resolves once the page has painted. Konva repaints a layer, and its hit canvas, on the next
 * animation frame, so a click that arrives in the same frame as the previous interaction is
 * hit-tested against the old picture (e.g. before a newly selected shape's handles exist).
 * A person sees the result of one action before starting the next; the pointer helpers wait the
 * same way so no spec needs its own wait.
 */
export async function nextPaint(page: Page): Promise<void> {
  await page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  )
}

export async function clickScreen(page: Page, x: number, y: number): Promise<void> {
  await page.mouse.click(x, y)
  await nextPaint(page)
}

export async function clickAt(page: Page, x: number, y: number): Promise<void> {
  const p = at(x, y)
  await clickScreen(page, p.x, p.y)
}

export async function dblclickAt(page: Page, x: number, y: number): Promise<void> {
  const p = at(x, y)
  await page.mouse.dblclick(p.x, p.y)
  await nextPaint(page)
}

export async function dragAt(page: Page, from: Pt, to: Pt): Promise<void> {
  const a = at(from.x, from.y)
  const b = at(to.x, to.y)
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move(b.x, b.y, { steps: 8 })
  await page.mouse.up()
  await nextPaint(page)
}

/** The shapes autosaved to localStorage (read back through the page, not through the app's store). */
export async function storedShapes(page: Page): Promise<unknown[]> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as { shapes: unknown[] }).shapes : []
  }, PLAN_KEY)
}

export async function expectStored(page: Page, shapes: unknown[]): Promise<void> {
  await expect.poll(() => storedShapes(page)).toMatchObject(shapes)
}

export async function expectStoredCount(page: Page, count: number): Promise<void> {
  await expect.poll(async () => (await storedShapes(page)).length).toBe(count)
}

export const tool = (page: Page, name: string): Locator => page.locator('.toolbar').getByRole('button', { name, exact: true })
export const planButton = (page: Page, name: string): Locator =>
  page.locator('.plan-controls').getByRole('button', { name, exact: true })

export async function chooseTool(page: Page, key: string): Promise<void> {
  await page.keyboard.press(key)
}
