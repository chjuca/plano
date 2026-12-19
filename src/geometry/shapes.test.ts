import { describe, expect, it } from 'vitest'
import {
  appendDraftPoint,
  canClosePolygon,
  canFinishDraft,
  edgeMidpoints,
  insertVertexAtEdge,
  removeVertexAt,
  resolveTextEdit,
  circleArea,
  circleCircumference,
  measureDraft,
  moveVertex,
  polygonArea,
  polygonPerimeter,
  polylineLength,
  snapRadius,
  translatePoints,
} from './index'
import { measure, withPoints } from '../shapes'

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

describe('walls and text measures', () => {
  it('measures a wall: total length and segments', () => {
    expect(
      measure({ type: 'wall', thickness: 0.2, points: [{ x: 0, y: 0 }, { x: 3, y: 4 }, { x: 3, y: 6 }] }),
    ).toEqual({ kind: 'wall', length: 7, segments: 2 })
  })
  it('measures a text as the text itself', () => {
    expect(measure({ type: 'text', x: 0, y: 0, text: 'Kitchen', size: 0.4 })).toEqual({ kind: 'text', text: 'Kitchen' })
  })
})

describe('wall drafts', () => {
  it('lets a wall return to its first point, unlike a polygon', () => {
    const d = [{ x: 0, y: 0 }, { x: 1, y: 0 }]
    expect(appendDraftPoint(d, { x: 0, y: 0 }, true)).toHaveLength(3)
    expect(appendDraftPoint(d, { x: 0, y: 0 })).toHaveLength(2)
    expect(appendDraftPoint(d, { x: 1, y: 0 }, true)).toHaveLength(2)
  })
  it('needs 2 distinct points for a wall and 3 for a polygon', () => {
    const two = [{ x: 0, y: 0 }, { x: 1, y: 0 }]
    expect(canFinishDraft('wall', two)).toBe(true)
    expect(canFinishDraft('polygon', two)).toBe(false)
    expect(canFinishDraft('wall', [{ x: 0, y: 0 }])).toBe(false)
    expect(canFinishDraft('wall', [{ x: 0, y: 0 }, { x: 0, y: 0 }])).toBe(false)
  })
  it('withPoints keeps the wall thickness', () => {
    const w = withPoints({ type: 'wall', points: [], thickness: 0.3 }, square)
    expect(w).toEqual({ type: 'wall', points: square, thickness: 0.3 })
    expect(withPoints({ type: 'polygon', points: [] }, square)).toEqual({ type: 'polygon', points: square })
  })
})

describe('edge midpoints', () => {
  const tri = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }]
  it('gives one snapped midpoint per edge of a closed polygon, including the closing edge', () => {
    const mids = edgeMidpoints(tri, true, 0.5)
    expect(mids.map((m) => m.edge)).toEqual([0, 1, 2])
    expect(mids[0]?.at).toEqual({ x: 2, y: 0 })
    expect(mids[1]?.at).toEqual({ x: 4, y: 1.5 })
    expect(mids[2]?.at).toEqual({ x: 2, y: 1.5 })
  })
  it('has no closing edge for an open wall', () => {
    expect(edgeMidpoints(tri, false, 0.5).map((m) => m.edge)).toEqual([0, 1])
  })
  it('skips edges whose snapped midpoint is an endpoint (0.5 m edge)', () => {
    const pts = [{ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 0.5, y: 4 }]
    expect(edgeMidpoints(pts, false, 0.5).map((m) => m.edge)).toEqual([1])
  })
  it('skips a 0.5 m edge in the opposite direction too', () => {
    const pts = [{ x: 1, y: 1 }, { x: 0.5, y: 1 }]
    expect(edgeMidpoints(pts, false, 0.5)).toEqual([])
  })
})

describe('insertVertexAtEdge', () => {
  const tri = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }]
  it('inserts after the edge start and reports the new index', () => {
    const r = insertVertexAtEdge(tri, 0, true, 0.5)
    expect(r?.index).toBe(1)
    expect(r?.points).toEqual([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }])
  })
  it('appends for the closing edge of a polygon', () => {
    const r = insertVertexAtEdge(tri, 2, true, 0.5)
    expect(r?.index).toBe(3)
    expect(r?.points[3]).toEqual({ x: 2, y: 1.5 })
  })
  it('returns null for an edge without a handle and does not mutate', () => {
    const tiny = [{ x: 0, y: 0 }, { x: 0.5, y: 0 }]
    expect(insertVertexAtEdge(tiny, 0, false, 0.5)).toBeNull()
    expect(insertVertexAtEdge(tri, 5, true, 0.5)).toBeNull()
    expect(tri).toHaveLength(3)
  })
})

describe('removeVertexAt', () => {
  it('removes a vertex above the minimum', () => {
    expect(removeVertexAt(square, 1, 3)).toEqual([square[0], square[2], square[3]])
  })
  it('does nothing at the minimum (3 for a polygon, 2 for a wall)', () => {
    expect(removeVertexAt(square.slice(0, 3), 0, 3)).toBeNull()
    expect(removeVertexAt([{ x: 0, y: 0 }, { x: 1, y: 1 }], 0, 2)).toBeNull()
    expect(removeVertexAt(square.slice(0, 3), 0, 2)).toHaveLength(2)
  })
  it('rejects an invalid index', () => {
    expect(removeVertexAt(square, 9, 3)).toBeNull()
    expect(removeVertexAt(square, -1, 3)).toBeNull()
  })
})

describe('resolveTextEdit', () => {
  it('commits a trimmed non-empty new text', () => {
    expect(resolveTextEdit('  Living room ', 'commit', null)).toEqual({ type: 'commit', text: 'Living room' })
  })
  it('cancels a new empty or whitespace text', () => {
    expect(resolveTextEdit('', 'commit', null)).toEqual({ type: 'cancel' })
    expect(resolveTextEdit('   ', 'commit', null)).toEqual({ type: 'cancel' })
  })
  it('Escape always cancels', () => {
    expect(resolveTextEdit('Kitchen', 'escape', null)).toEqual({ type: 'cancel' })
    expect(resolveTextEdit('Kitchen', 'escape', 'Old')).toEqual({ type: 'cancel' })
  })
  it('keeps the old text when an edit is emptied', () => {
    expect(resolveTextEdit('  ', 'commit', 'Old')).toEqual({ type: 'cancel' })
  })
  it('changes nothing when the edit is unchanged, commits when it differs', () => {
    expect(resolveTextEdit(' Old ', 'commit', 'Old')).toEqual({ type: 'cancel' })
    expect(resolveTextEdit('New', 'commit', 'Old')).toEqual({ type: 'commit', text: 'New' })
  })
  it('limits the text to 80 characters', () => {
    const r = resolveTextEdit('x'.repeat(120), 'commit', null)
    expect(r.type === 'commit' && r.text.length).toBe(80)
  })
})
