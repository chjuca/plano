import { describe, expect, it } from 'vitest'
import {
  appendDraftPoint,
  canClosePolygon,
  circleArea,
  circleCircumference,
  measure,
  measureDraft,
  moveVertex,
  polygonArea,
  polygonPerimeter,
  polylineLength,
  snapRadius,
  translatePoints,
} from './index'

const square = [
  { x: 0, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 4 },
  { x: 0, y: 4 },
]
// L-shape: 4×4 square with a 2×2 notch removed → area 12, perimeter 16
const lShape = [
  { x: 0, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 2 },
  { x: 2, y: 2 },
  { x: 2, y: 4 },
  { x: 0, y: 4 },
]

describe('polygon measures', () => {
  it('computes the area for both windings', () => {
    expect(polygonArea(square)).toBe(16)
    expect(polygonArea([...square].reverse())).toBe(16)
  })
  it('computes the area of an L-shape', () => {
    expect(polygonArea(lShape)).toBe(12)
    expect(polygonArea([...lShape].reverse())).toBe(12)
  })
  it('is zero for fewer than three non-collinear points', () => {
    expect(polygonArea([])).toBe(0)
    expect(polygonArea([{ x: 1, y: 1 }, { x: 3, y: 3 }])).toBe(0)
  })
  it('computes the perimeter of the closed shape', () => {
    expect(polygonPerimeter(square)).toBe(16)
    expect(polygonPerimeter(lShape)).toBe(16)
    expect(polygonPerimeter([{ x: 0, y: 0 }, { x: 3, y: 4 }, { x: 0, y: 4 }])).toBe(12)
  })
  it('computes the open path length', () => {
    expect(polylineLength(square)).toBe(12)
    expect(polylineLength([{ x: 1, y: 1 }])).toBe(0)
  })
})

describe('polygon editing helpers', () => {
  it('translates every point by the delta without mutating', () => {
    const moved = translatePoints(square, 1.5, -0.5)
    expect(moved[0]).toEqual({ x: 1.5, y: -0.5 })
    expect(moved[2]).toEqual({ x: 5.5, y: 3.5 })
    expect(square[0]).toEqual({ x: 0, y: 0 })
  })
  it('moves a single vertex', () => {
    const moved = moveVertex(square, 2, { x: 6, y: 5 })
    expect(moved[2]).toEqual({ x: 6, y: 5 })
    expect(moved.filter((_, i) => i !== 2)).toEqual(square.filter((_, i) => i !== 2))
  })
})

describe('polygon draft', () => {
  it('appends distinct points', () => {
    const d = appendDraftPoint([{ x: 0, y: 0 }], { x: 1, y: 0 })
    expect(d).toEqual([{ x: 0, y: 0 }, { x: 1, y: 0 }])
  })
  it('ignores a repeat of the last or first vertex', () => {
    const d = [{ x: 0, y: 0 }, { x: 1, y: 0 }]
    expect(appendDraftPoint(d, { x: 1, y: 0 })).toEqual(d)
    expect(appendDraftPoint(d, { x: 0, y: 0 })).toEqual(d)
  })
  it('needs three distinct vertices to close', () => {
    expect(canClosePolygon([])).toBe(false)
    expect(canClosePolygon([{ x: 0, y: 0 }, { x: 1, y: 0 }])).toBe(false)
    expect(canClosePolygon([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }])).toBe(false)
    expect(canClosePolygon([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }])).toBe(true)
  })
  it('measures the draft: count, length so far, area from 3 points', () => {
    expect(measureDraft([{ x: 0, y: 0 }, { x: 3, y: 4 }])).toEqual({ vertices: 2, length: 5, area: null })
    expect(measureDraft(square)).toEqual({ vertices: 4, length: 12, area: 16 })
  })
})

describe('circles', () => {
  it('computes area and circumference', () => {
    expect(circleArea(2)).toBeCloseTo(4 * Math.PI, 10)
    expect(circleCircumference(2)).toBeCloseTo(4 * Math.PI, 10)
  })
  it('snaps the radius from the centre to the pointer', () => {
    expect(snapRadius({ x: 1, y: 1 }, { x: 3.1, y: 1 }, 0.5)).toBe(2)
    expect(snapRadius({ x: 0, y: 0 }, { x: 3, y: 4 }, 0.5)).toBe(5)
    expect(snapRadius({ x: 0, y: 0 }, { x: -1.3, y: 0 }, 0.5)).toBe(1.5)
  })
  it('gives a radius below the minimum for tiny drags', () => {
    expect(snapRadius({ x: 0, y: 0 }, { x: 0.2, y: 0.1 }, 0.5)).toBeLessThan(0.5)
  })
})

describe('measure', () => {
  it('measures a rect', () => {
    expect(measure({ type: 'rect', x: 0, y: 0, width: 3, height: 2 })).toEqual({
      kind: 'rect',
      width: 3,
      height: 2,
      area: 6,
    })
  })
  it('measures a polygon', () => {
    expect(measure({ type: 'polygon', points: lShape })).toEqual({
      kind: 'polygon',
      area: 12,
      perimeter: 16,
      vertices: 6,
    })
  })
  it('measures a circle', () => {
    const m = measure({ type: 'circle', cx: 1, cy: 1, radius: 1.5 })
    expect(m.kind).toBe('circle')
    if (m.kind !== 'circle') return
    expect(m.radius).toBe(1.5)
    expect(m.diameter).toBe(3)
    expect(m.area).toBeCloseTo(2.25 * Math.PI, 10)
    expect(m.circumference).toBeCloseTo(3 * Math.PI, 10)
  })
})
