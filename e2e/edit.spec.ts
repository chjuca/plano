import { expect, test } from '@playwright/test'
import { DEFAULT_VIEWPORT } from '../src/viewport'
import { circle, clickAt, dblclickAt, dragAt, expectStored, openApp, plan, polygon, rect, text } from './helpers'

test('moves a rectangle, snapped to the grid', async ({ page }) => {
  await openApp(page, { plan: plan(rect('r', 3, 2, 4, 3)) })
  await dragAt(page, { x: 5, y: 3.5 }, { x: 7, y: 3.5 })
  await expectStored(page, [{ id: 'r', x: 5, y: 2, width: 4, height: 3 }])
})

test('resizes a rectangle from a side handle', async ({ page }) => {
  await openApp(page, { plan: plan(rect('r', 3, 2, 4, 3)) })
  await clickAt(page, 5, 3.5) // select it
  await dragAt(page, { x: 7, y: 3.5 }, { x: 9, y: 3.5 })
  await expectStored(page, [{ id: 'r', x: 3, y: 2, width: 6, height: 3 }])
})

test('changes the radius of a circle with its handle', async ({ page }) => {
  await openApp(page, { plan: plan(circle('c', 6, 5, 2)) })
  await clickAt(page, 6, 5)
  await dragAt(page, { x: 8, y: 5 }, { x: 9, y: 5 }) // radius handle on the right edge
  await expectStored(page, [{ id: 'c', cx: 6, cy: 5, radius: 3 }])
})

const square = polygon('p', [{ x: 3, y: 2 }, { x: 7, y: 2 }, { x: 7, y: 6 }, { x: 3, y: 6 }])

test('adds a vertex with the + handle on an edge', async ({ page }) => {
  await openApp(page, { plan: plan(square) })
  await clickAt(page, 5, 4) // select the polygon
  await clickAt(page, 5, 2) // "+" at the midpoint of the top edge
  await expectStored(page, [
    { id: 'p', points: [{ x: 3, y: 2 }, { x: 5, y: 2 }, { x: 7, y: 2 }, { x: 7, y: 6 }, { x: 3, y: 6 }] },
  ])
})

test('removes the active vertex with Delete, not the whole shape', async ({ page }) => {
  await openApp(page, { plan: plan(square) })
  await clickAt(page, 5, 4)
  await clickAt(page, 7, 2) // click the vertex handle: it becomes active
  await page.keyboard.press('Delete')
  await expectStored(page, [{ id: 'p', points: [{ x: 3, y: 2 }, { x: 7, y: 6 }, { x: 3, y: 6 }] }])
})

test('drags a vertex to a new snapped position', async ({ page }) => {
  await openApp(page, { plan: plan(square) })
  await clickAt(page, 5, 4)
  await dragAt(page, { x: 7, y: 6 }, { x: 9, y: 7 })
  await expectStored(page, [{ id: 'p', points: [{ x: 3, y: 2 }, { x: 7, y: 2 }, { x: 9, y: 7 }, { x: 3, y: 6 }] }])
})

test('edits a label in place with a double-click', async ({ page }) => {
  await openApp(page, { plan: plan(text('t', 4, 4, 'Old')) })
  // A point inside the label, 12 px right of and 10 px below its top-left corner at (4, 4) m.
  await dblclickAt(page, 4 + 12 / DEFAULT_VIEWPORT.scale, 4 + 10 / DEFAULT_VIEWPORT.scale)
  const input = page.getByLabel('Label text')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('Old')
  await input.fill('New name')
  await page.keyboard.press('Enter')
  await expectStored(page, [{ id: 't', text: 'New name' }])
})
