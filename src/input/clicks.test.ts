import { describe, expect, it } from 'vitest'
import { isDoubleClick, isDoubleClickOnLastPoint } from './clicks'

const click = (time: number, x: number, y: number) => ({ time, x, y })

describe('isDoubleClick', () => {
  it('is true for a fast second click on the same spot', () => {
    expect(isDoubleClick(click(1000, 200, 150), click(1100, 200, 150))).toBe(true)
    expect(isDoubleClick(click(1000, 200, 150), click(1250, 203, 152))).toBe(true)
  })
  it('is false for fast clicks on different spots', () => {
    expect(isDoubleClick(click(1000, 200, 150), click(1100, 400, 150))).toBe(false)
    expect(isDoubleClick(click(1000, 200, 150), click(1100, 200, 160))).toBe(false)
  })
  it('is false for a slow second click on the same spot', () => {
    expect(isDoubleClick(click(1000, 200, 150), click(1600, 200, 150))).toBe(false)
  })
  it('is false without a previous click', () => {
    expect(isDoubleClick(null, click(1000, 0, 0))).toBe(false)
  })
})

describe('isDoubleClickOnLastPoint', () => {
  const A = { x: 0, y: 0 }
  const B = { x: 2, y: 0 }
  const C = { x: 2, y: 2 }
  const placed = (time: number, x: number, y: number, point: { x: number; y: number }, draftLength: number) => ({
    click: click(time, x, y),
    point,
    draftLength,
  })

  it('finishes on a real double-click at the same spot as the last placed point', () => {
    const prev = placed(1000, 200, 150, C, 3)
    expect(isDoubleClickOnLastPoint(prev, click(1100, 201, 150), [A, B, C])).toBe(true)
  })
  it('adds points for fast clicks on different spots', () => {
    const prev = placed(1000, 200, 150, B, 2)
    expect(isDoubleClickOnLastPoint(prev, click(1100, 300, 150), [A, B])).toBe(false)
  })
  it('forgets the click after undo: same spot again adds the point', () => {
    // click A, click B, Backspace → draft [A]; clicking B again must not count as a double-click
    const prev = placed(1000, 200, 150, B, 2)
    expect(isDoubleClickOnLastPoint(prev, click(1100, 200, 150), [A])).toBe(false)
  })
  it('forgets the click after Escape, finish or a tool change (empty draft)', () => {
    const prev = placed(1000, 200, 150, A, 1)
    expect(isDoubleClickOnLastPoint(prev, click(1100, 200, 150), [])).toBe(false)
  })
  it('does not match when the draft changed in length even if the last point is equal', () => {
    const prev = placed(1000, 200, 150, B, 2)
    expect(isDoubleClickOnLastPoint(prev, click(1100, 200, 150), [A, C, B])).toBe(false)
  })
  it('is false without a previous placed click', () => {
    expect(isDoubleClickOnLastPoint(null, click(1100, 200, 150), [A])).toBe(false)
  })
  it('is false for a slow second click', () => {
    expect(isDoubleClickOnLastPoint(placed(1000, 200, 150, B, 2), click(1700, 200, 150), [A, B])).toBe(false)
  })
})
