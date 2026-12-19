import { describe, expect, it } from 'vitest'
import {
  DEFAULT_VIEWPORT,
  MAX_SCALE,
  MIN_SCALE,
  gridLines,
  gridLevels,
  isNearWorldPoint,
  levelOpacity,
  snapScreenBox,
  screenToWorld,
  visibleWorldBounds,
  worldToScreen,
  zoomAt,
  zoomPercent,
  type Viewport,
} from './index'

const vp: Viewport = { scale: 80, offsetX: 120, offsetY: -40 }

describe('screen/world conversion', () => {
  it('round-trips screen → world → screen', () => {
    const p = { x: 333, y: 217 }
    const back = worldToScreen(vp, screenToWorld(vp, p))
    expect(back.x).toBeCloseTo(p.x, 9)
    expect(back.y).toBeCloseTo(p.y, 9)
  })
  it('maps the offset to the world origin', () => {
    expect(screenToWorld(vp, { x: 120, y: -40 })).toEqual({ x: 0, y: 0 })
  })
  it('converts meters to pixels using the scale', () => {
    expect(worldToScreen(vp, { x: 1, y: 2 })).toEqual({ x: 200, y: 120 })
  })
})

describe('zoomAt', () => {
  const anchor = { x: 400, y: 300 }
  it('keeps the world point under the anchor fixed', () => {
    const before = screenToWorld(vp, anchor)
    for (const factor of [1.1, 0.8, 2]) {
      const next = zoomAt(vp, anchor, factor)
      const after = screenToWorld(next, anchor)
      expect(after.x).toBeCloseTo(before.x, 9)
      expect(after.y).toBeCloseTo(before.y, 9)
    }
  })
  it('multiplies the scale by the factor', () => {
    expect(zoomAt(vp, anchor, 1.25).scale).toBeCloseTo(100, 9)
  })
  it('clamps at the maximum and still keeps the anchor fixed', () => {
    const before = screenToWorld(vp, anchor)
    const next = zoomAt(vp, anchor, 1000)
    expect(next.scale).toBe(MAX_SCALE)
    const after = screenToWorld(next, anchor)
    expect(after.x).toBeCloseTo(before.x, 9)
    expect(after.y).toBeCloseTo(before.y, 9)
  })
  it('clamps at the minimum', () => {
    expect(zoomAt(vp, anchor, 0.0001).scale).toBe(MIN_SCALE)
  })
})

describe('visibleWorldBounds', () => {
  it('returns the world rectangle covered by the screen', () => {
    const b = visibleWorldBounds({ scale: 50, offsetX: 100, offsetY: 50 }, 500, 300)
    expect(b).toEqual({ minX: -2, minY: -1, maxX: 8, maxY: 5 })
  })
})

describe('zoomPercent', () => {
  it('is 100 at the default scale', () => {
    expect(zoomPercent(DEFAULT_VIEWPORT)).toBe(100)
    expect(zoomPercent({ ...DEFAULT_VIEWPORT, scale: 100 })).toBe(200)
  })
})

describe('levelOpacity', () => {
  it('is fully visible when spacing is comfortable and zero when too dense', () => {
    expect(levelOpacity(0.5, 100)).toBe(1)
    expect(levelOpacity(0.5, MIN_SCALE)).toBe(0)
  })
  it('fades monotonically in between', () => {
    expect(levelOpacity(0.5, 24)).toBeGreaterThan(0)
    expect(levelOpacity(0.5, 24)).toBeLessThan(1)
    expect(levelOpacity(0.5, 28)).toBeGreaterThan(levelOpacity(0.5, 24))
  })
})

describe('gridLevels', () => {
  it('is 0.5 m minor / 1 m major at the default zoom', () => {
    expect(gridLevels(50)).toEqual({ minorStep: 0.5, majorStep: 1, minorOpacity: 1 })
  })
  it('moves to 1 m / 5 m when 0.5 m lines vanish', () => {
    const l = gridLevels(MIN_SCALE)
    expect(l.minorStep).toBe(1)
    expect(l.majorStep).toBe(5)
    expect(l.minorOpacity).toBeLessThan(1)
  })
  it('fades the 0.5 m level in at the switch point', () => {
    const l = gridLevels(18) // 0.5 m = 9 px: just visible
    expect(l.minorStep).toBe(0.5)
    expect(l.minorOpacity).toBeGreaterThan(0)
    expect(l.minorOpacity).toBeLessThan(0.2)
  })
  it('never lets the minor spacing get denser than the fade-out limit', () => {
    for (let scale = MIN_SCALE; scale <= MAX_SCALE; scale += 5) {
      const l = gridLevels(scale)
      expect(l.minorStep * scale).toBeGreaterThan(8)
      expect(l.majorStep).toBeGreaterThanOrEqual(l.minorStep)
    }
  })
})

describe('snapScreenBox', () => {
  const v: Viewport = { scale: 100, offsetX: 10, offsetY: 20 }
  // world rect (1, 1, 2 × 2) → screen (110, 120, 200 × 200)
  const prev = { x: 110, y: 120, width: 200, height: 200 }

  it('snaps a screen box to the world grid and maps it back', () => {
    // right handle: world right 3.32 → 3.5
    const out = snapScreenBox(prev, { x: 110, y: 120, width: 232, height: 200 }, 'middle-right', v, 0.5, 0.5)
    expect(out.x).toBeCloseTo(110, 9)
    expect(out.width).toBeCloseTo(250, 9)
    expect(out.y).toBeCloseTo(120, 9)
    expect(out.height).toBeCloseTo(200, 9)
  })
  it('keeps the right edge (world x=3) fixed at the minimum size with a left handle', () => {
    const out = snapScreenBox(prev, { x: 305, y: 120, width: 5, height: 200 }, 'middle-left', v, 0.5, 0.5)
    expect(out.x).toBeCloseTo(260, 9) // world 2.5
    expect(out.width).toBeCloseTo(50, 9) // right edge stays at screen 310
  })
  it('keeps the bottom edge fixed at the minimum size with a top handle', () => {
    const out = snapScreenBox(prev, { x: 110, y: 315, width: 200, height: 5 }, 'top-center', v, 0.5, 0.5)
    expect(out.y).toBeCloseTo(270, 9)
    expect(out.height).toBeCloseTo(50, 9)
  })
})

describe('gridLines', () => {
  const bounds = { minX: -0.3, minY: 0.2, maxX: 2.1, maxY: 1.2 }
  it('only returns lines inside the bounds', () => {
    const g = gridLines(bounds, 50)
    expect(g.vertical.map((l) => l.position)).toEqual([0, 0.5, 1, 1.5, 2])
    expect(g.horizontal.map((l) => l.position)).toEqual([0.5, 1])
    for (const l of g.vertical) {
      expect(l.position).toBeGreaterThanOrEqual(bounds.minX)
      expect(l.position).toBeLessThanOrEqual(bounds.maxX)
    }
  })
  it('marks whole meters as major', () => {
    const g = gridLines(bounds, 50)
    expect(g.vertical.filter((l) => l.major).map((l) => l.position)).toEqual([0, 1, 2])
  })
  it('handles negative coordinates', () => {
    const g = gridLines({ minX: -2.2, minY: 0, maxX: -0.9, maxY: 0 }, 50)
    expect(g.vertical.map((l) => l.position)).toEqual([-2, -1.5, -1])
    expect(g.vertical.filter((l) => l.major).map((l) => l.position)).toEqual([-2, -1])
  })
  it('uses coarser levels when zoomed far out', () => {
    const wide = { minX: -3, minY: 0, maxX: 12, maxY: 0 }
    const g = gridLines(wide, MIN_SCALE)
    expect(g.minorStep).toBe(1)
    expect(g.vertical.map((l) => l.position)).toEqual([-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(g.vertical.filter((l) => l.major).map((l) => l.position)).toEqual([0, 5, 10])
  })
  it('reports the minor opacity alongside the lines', () => {
    expect(gridLines(bounds, 50).minorOpacity).toBe(1)
  })
})

describe('isNearWorldPoint', () => {
  const v: Viewport = { scale: 50, offsetX: 100, offsetY: 100 }
  const world = { x: 2, y: 1 } // screen (200, 150)
  it('is true within the pixel radius and false outside', () => {
    expect(isNearWorldPoint(v, { x: 208, y: 150 }, world, 10)).toBe(true)
    expect(isNearWorldPoint(v, { x: 211, y: 150 }, world, 10)).toBe(false)
  })
  it('uses screen pixels at any zoom', () => {
    const zoomed = zoomAt(v, { x: 0, y: 0 }, 4)
    const target = worldToScreen(zoomed, world)
    expect(isNearWorldPoint(zoomed, { x: target.x + 9, y: target.y }, world, 10)).toBe(true)
    expect(isNearWorldPoint(zoomed, { x: target.x + 12, y: target.y }, world, 10)).toBe(false)
  })
})
