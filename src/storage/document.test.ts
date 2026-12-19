import { describe, expect, it } from 'vitest'
import { parseDocument } from './document'

const rect = { id: 'r', type: 'rect', x: 1, y: 2, width: 3, height: 4 }
const poly = { id: 'p', type: 'polygon', points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }] }
const wall = { id: 'w', type: 'wall', thickness: 0.2, points: [{ x: 0, y: 0 }, { x: 2, y: 0 }] }
const circle = { id: 'c', type: 'circle', cx: 1, cy: 1, radius: 2 }
const text = { id: 't', type: 'text', x: 0, y: 0, text: 'Kitchen', size: 0.4 }
const doc = (...shapes: unknown[]) => ({ version: 1, shapes })

describe('parseDocument', () => {
  it('accepts a valid plan with every shape type', () => {
    expect(parseDocument(doc(rect, poly, wall, circle, text))).toEqual(doc(rect, poly, wall, circle, text))
  })
  it('accepts an empty plan', () => {
    expect(parseDocument(doc())).toEqual({ version: 1, shapes: [] })
  })
  it('rejects non-objects, wrong versions and a missing shapes array', () => {
    for (const bad of [null, undefined, 3, 'x', [], { version: 2, shapes: [] }, { version: 1 }, { version: 1, shapes: {} }]) {
      expect(parseDocument(bad)).toBeNull()
    }
  })
  it('drops invalid shapes and keeps the valid ones', () => {
    const result = parseDocument(doc(rect, { id: 'x', type: 'blob' }, null, 5, circle))
    expect(result?.shapes.map((s) => s.id)).toEqual(['r', 'c'])
  })
  it('drops shapes with a missing or empty id', () => {
    expect(parseDocument(doc({ ...rect, id: '' }, { ...rect, id: 7 }, { ...rect, id: undefined }))?.shapes).toEqual([])
  })
  it('keeps only the first of duplicate ids', () => {
    const result = parseDocument(doc(rect, { ...circle, id: 'r' }, { ...rect, x: 9 }))
    expect(result?.shapes).toEqual([rect])
  })
  it('ignores unknown extra fields', () => {
    const result = parseDocument({ version: 1, shapes: [{ ...rect, color: 'red' }], extra: true })
    expect(result?.shapes[0]).toEqual(rect)
  })

  describe('rect', () => {
    it.each([
      ['non-finite x', { x: Infinity }],
      ['NaN y', { y: NaN }],
      ['string width', { width: '3' }],
      ['zero width', { width: 0 }],
      ['negative height', { height: -1 }],
    ])('rejects %s', (_n, patch) => {
      expect(parseDocument(doc({ ...rect, ...patch }))?.shapes).toEqual([])
    })
  })
  describe('polygon and wall', () => {
    it('needs 3 points for a polygon and 2 for a wall', () => {
      expect(parseDocument(doc({ ...poly, points: poly.points.slice(0, 2) }))?.shapes).toEqual([])
      expect(parseDocument(doc({ ...wall, points: wall.points.slice(0, 1) }))?.shapes).toEqual([])
    })
    it('rejects bad points', () => {
      expect(parseDocument(doc({ ...poly, points: [...poly.points.slice(0, 2), { x: 1 }] }))?.shapes).toEqual([])
      expect(parseDocument(doc({ ...poly, points: [...poly.points.slice(0, 2), { x: 1, y: NaN }] }))?.shapes).toEqual([])
      expect(parseDocument(doc({ ...poly, points: 'abc' }))?.shapes).toEqual([])
    })
    it('requires a positive wall thickness', () => {
      expect(parseDocument(doc({ ...wall, thickness: 0 }))?.shapes).toEqual([])
      expect(parseDocument(doc({ ...wall, thickness: undefined }))?.shapes).toEqual([])
    })
  })
  describe('circle', () => {
    it('requires a positive radius and finite centre', () => {
      expect(parseDocument(doc({ ...circle, radius: 0 }))?.shapes).toEqual([])
      expect(parseDocument(doc({ ...circle, cx: NaN }))?.shapes).toEqual([])
    })
  })
  describe('text', () => {
    it('requires non-empty text of at most 80 characters and a positive size', () => {
      expect(parseDocument(doc({ ...text, text: '' }))?.shapes).toEqual([])
      expect(parseDocument(doc({ ...text, text: '   ' }))?.shapes).toEqual([])
      expect(parseDocument(doc({ ...text, text: 5 }))?.shapes).toEqual([])
      expect(parseDocument(doc({ ...text, text: 'x'.repeat(81) }))?.shapes).toEqual([])
      expect(parseDocument(doc({ ...text, text: 'x'.repeat(80) }))?.shapes).toHaveLength(1)
      expect(parseDocument(doc({ ...text, size: 0 }))?.shapes).toEqual([])
    })
  })
})

describe('parseDocument key order', () => {
  it('writes id first, then the fields in the order the app creates them, so saved JSON text is stable', () => {
    const result = parseDocument(doc(rect, poly, wall, circle, text))
    expect(result?.shapes.map((s) => Object.keys(s))).toEqual([
      ['id', 'type', 'x', 'y', 'width', 'height'],
      ['id', 'type', 'points'],
      ['id', 'type', 'points', 'thickness'],
      ['id', 'type', 'cx', 'cy', 'radius'],
      ['id', 'type', 'x', 'y', 'text', 'size'],
    ])
  })
})
