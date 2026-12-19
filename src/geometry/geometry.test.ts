import { describe, expect, it } from 'vitest'
import { isEmptyRect, rectArea, rectFromNodeAttrs, rectFromPoints, snap, snapPoint, snapRect, snapResizedRect } from './index'

describe('snap', () => {
  it('snaps to the nearest step', () => {
    expect(snap(0.74, 0.5)).toBe(0.5)
    expect(snap(0.76, 0.5)).toBe(1)
    expect(snap(2.2, 0.5)).toBe(2)
  })
  it('rounds exact halves up', () => {
    expect(snap(0.25, 0.5)).toBe(0.5)
    expect(snap(0.75, 0.5)).toBe(1)
  })
  it('handles negatives', () => {
    expect(snap(-0.74, 0.5)).toBe(-0.5)
    expect(snap(-0.76, 0.5)).toBe(-1)
    expect(snap(-0.25, 0.5)).toBe(0)
    expect(Object.is(snap(-0.1, 0.5), 0)).toBe(true)
  })
  it('keeps values already on the grid', () => {
    expect(snap(3, 0.5)).toBe(3)
    expect(snap(-1.5, 0.5)).toBe(-1.5)
  })
  it('snapPoint snaps both axes', () => {
    expect(snapPoint({ x: 1.3, y: -0.8 }, 0.5)).toEqual({ x: 1.5, y: -1 })
  })
})

describe('rectFromPoints', () => {
  const a = { x: 1, y: 1 }
  it.each([
    ['down-right', { x: 4, y: 3 }],
    ['down-left', { x: -2, y: 3 }],
    ['up-right', { x: 4, y: -1 }],
    ['up-left', { x: -2, y: -1 }],
  ])('normalizes a %s drag', (_name, b) => {
    const r = rectFromPoints(a, b)
    expect(r.x).toBe(Math.min(a.x, b.x))
    expect(r.y).toBe(Math.min(a.y, b.y))
    expect(r.width).toBe(Math.abs(a.x - b.x))
    expect(r.height).toBe(Math.abs(a.y - b.y))
  })
  it('is symmetric in its arguments', () => {
    const b = { x: -2, y: 5 }
    expect(rectFromPoints(a, b)).toEqual(rectFromPoints(b, a))
  })
  it('yields zero size for identical points', () => {
    const r = rectFromPoints(a, a)
    expect(isEmptyRect(r)).toBe(true)
  })
  it('flags a zero-width or zero-height rect as empty', () => {
    expect(isEmptyRect({ width: 0, height: 3 })).toBe(true)
    expect(isEmptyRect({ width: 3, height: 0 })).toBe(true)
    expect(isEmptyRect({ width: 1, height: 1 })).toBe(false)
  })
})

describe('rectArea', () => {
  it('multiplies width by height', () => {
    expect(rectArea({ width: 4, height: 2.5 })).toBe(10)
  })
})

describe('snapRect', () => {
  it('snaps edges and enforces the minimum size', () => {
    expect(snapRect({ x: 0.1, y: 0.1, width: 2.4, height: 1.1 }, 0.5, 0.5)).toEqual({
      x: 0,
      y: 0,
      width: 2.5,
      height: 1,
    })
    expect(snapRect({ x: 1, y: 1, width: 0.1, height: 0.2 }, 0.5, 0.5)).toEqual({
      x: 1,
      y: 1,
      width: 0.5,
      height: 0.5,
    })
  })
})

describe('rectFromNodeAttrs', () => {
  it('folds the node scale into the size and snaps', () => {
    expect(
      rectFromNodeAttrs({ x: 1, y: 1, width: 2, height: 2, scaleX: 1.3, scaleY: 0.8 }, 0.5, 0.5),
    ).toEqual({ x: 1, y: 1, width: 2.5, height: 1.5 })
  })
  it('enforces the minimum size when scaled down', () => {
    expect(
      rectFromNodeAttrs({ x: 0, y: 0, width: 4, height: 4, scaleX: 0.01, scaleY: 0.01 }, 0.5, 0.5),
    ).toEqual({ x: 0, y: 0, width: 0.5, height: 0.5 })
  })
  it('snaps a moved origin together with the scaled size', () => {
    expect(
      rectFromNodeAttrs({ x: 0.6, y: -0.3, width: 1, height: 1, scaleX: 2, scaleY: 2 }, 0.5, 0.5),
    ).toEqual({ x: 0.5, y: -0.5, width: 2, height: 2 })
  })
})

describe('snapResizedRect', () => {
  // right edge at x=10, bottom edge at y=7
  const prev = { x: 4, y: 3, width: 6, height: 4 }
  const run = (next: { x: number; y: number; width: number; height: number }, anchor: string | null) =>
    snapResizedRect(prev, next, anchor, 0.5, 0.5)

  it('snaps a normal resize like before', () => {
    expect(run({ x: 4, y: 3, width: 7.3, height: 4 }, 'middle-right')).toEqual({ x: 4, y: 3, width: 7.5, height: 4 })
    expect(run({ x: 2.8, y: 3, width: 7.2, height: 4 }, 'middle-left')).toEqual({ x: 3, y: 3, width: 7, height: 4 })
    expect(run({ x: 4, y: 1.2, width: 6, height: 5.8 }, 'top-center')).toEqual({ x: 4, y: 1, width: 6, height: 6 })
    expect(run({ x: 4, y: 3, width: 6, height: 5.3 }, 'bottom-center')).toEqual({ x: 4, y: 3, width: 6, height: 5.5 })
  })
  it('keeps the right edge fixed at the minimum (left handle)', () => {
    expect(run({ x: 9.9, y: 3, width: 0.1, height: 4 }, 'middle-left')).toEqual({ x: 9.5, y: 3, width: 0.5, height: 4 })
  })
  it('keeps the bottom edge fixed at the minimum (top handle)', () => {
    expect(run({ x: 4, y: 6.9, width: 6, height: 0.1 }, 'top-center')).toEqual({ x: 4, y: 6.5, width: 6, height: 0.5 })
  })
  it('keeps the left edge fixed at the minimum (right handle)', () => {
    expect(run({ x: 4, y: 3, width: 0.1, height: 4 }, 'middle-right')).toEqual({ x: 4, y: 3, width: 0.5, height: 4 })
  })
  it('keeps the top edge fixed at the minimum (bottom handle)', () => {
    expect(run({ x: 4, y: 3, width: 6, height: 0.1 }, 'bottom-center')).toEqual({ x: 4, y: 3, width: 6, height: 0.5 })
  })
  it('keeps the bottom-right corner fixed at the minimum (top-left handle)', () => {
    expect(run({ x: 9.9, y: 6.9, width: 0.1, height: 0.1 }, 'top-left')).toEqual({ x: 9.5, y: 6.5, width: 0.5, height: 0.5 })
  })
  it('keeps the top-left corner fixed at the minimum (bottom-right handle)', () => {
    expect(run({ x: 4, y: 3, width: 0.1, height: 0.1 }, 'bottom-right')).toEqual({ x: 4, y: 3, width: 0.5, height: 0.5 })
  })
  it('stops at the minimum on the original side when the pointer overshoots the fixed edge', () => {
    // left handle dragged past the right edge (x=10): negative width or x beyond it
    expect(run({ x: 12, y: 3, width: -2, height: 4 }, 'middle-left')).toEqual({ x: 9.5, y: 3, width: 0.5, height: 4 })
    expect(run({ x: 14, y: 3, width: 1, height: 4 }, 'middle-left')).toEqual({ x: 9.5, y: 3, width: 0.5, height: 4 })
    // right handle dragged past the left edge (x=4)
    expect(run({ x: 4, y: 3, width: -3, height: 4 }, 'middle-right')).toEqual({ x: 4, y: 3, width: 0.5, height: 4 })
    // top handle past the bottom edge
    expect(run({ x: 4, y: 9, width: 6, height: -2 }, 'top-center')).toEqual({ x: 4, y: 6.5, width: 6, height: 0.5 })
  })
  it('does not move the untouched axis of a side handle', () => {
    expect(run({ x: 4.2, y: 3.1, width: 6.1, height: 5 }, 'bottom-center')).toEqual({ x: 4, y: 3, width: 6, height: 5 })
  })
  it('falls back to a plain snap without an anchor', () => {
    expect(run({ x: 0.1, y: 0.1, width: 2.4, height: 1.1 }, null)).toEqual({ x: 0, y: 0, width: 2.5, height: 1 })
  })
})
