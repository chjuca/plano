import { describe, expect, it } from 'vitest'
import type { Shape, ShapeType } from '../model'
import { MIN_POINTS } from '../model'
import { definitionOf, definitions, isPointsShape, isShapeType, measure, parseShapeGeometry, withPoints } from './index'

/** One sample of every shape type; the mapped type makes a missing sample a compile error. */
const samples: { [K in ShapeType]: Extract<Shape, { type: K }> } = {
  rect: { id: 'r', type: 'rect', x: 1, y: 2, width: 3, height: 4 },
  polygon: { id: 'p', type: 'polygon', points: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }] },
  circle: { id: 'c', type: 'circle', cx: 2, cy: 2, radius: 1.5 },
  wall: { id: 'w', type: 'wall', thickness: 0.2, points: [{ x: 0, y: 0 }, { x: 5, y: 0 }] },
  text: { id: 't', type: 'text', x: 1, y: 1, text: 'Hall', size: 0.4 },
}
const types = Object.keys(samples) as ShapeType[]

const geometryOf = (shape: Shape) => {
  const { id: _id, ...geometry } = shape
  void _id
  return geometry
}

describe('shape registry', () => {
  it('has exactly one definition per shape type', () => {
    expect(Object.keys(definitions).sort()).toEqual([...types].sort())
  })
  it.each(types)('%s: dispatches by type and describes itself', (type) => {
    const shape = samples[type]
    const def = definitionOf(shape)
    expect(def).toBe(definitions[type])
    const b = def.bounds(shape)
    expect([b.minX, b.minY, b.maxX, b.maxY].every(Number.isFinite)).toBe(true)
    expect(b.maxX).toBeGreaterThan(b.minX)
    expect(b.maxY).toBeGreaterThan(b.minY)
    expect(def.measure(shape).kind).toBe(type)
    expect(measure(shape)).toEqual(def.measure(shape))
    expect(def.statusItems(shape).length).toBeGreaterThan(0)
    expect(def.toSvg(shape)).toContain(`data-type="${type}"`)
    expect(typeof def.toolHint(false)).toBe('string')
  })
  it.each(types)('%s: parse accepts its own geometry and rejects an empty object', (type) => {
    const shape = samples[type]
    expect(parseShapeGeometry({ ...shape })).toEqual(geometryOf(shape))
    expect(definitions[type].parse({ type })).toBeNull()
  })
  it('knows which strings are shape types', () => {
    for (const type of types) expect(isShapeType(type)).toBe(true)
    for (const bad of ['blob', 'select', 'hand', '', 'toString', 3, null, undefined]) expect(isShapeType(bad)).toBe(false)
  })
  it('rejects an unknown type when parsing', () => {
    expect(parseShapeGeometry({ type: 'blob' })).toBeNull()
    expect(parseShapeGeometry({ type: 'toString' })).toBeNull()
  })
})

describe('point-based shapes', () => {
  it('are the polygon and the wall, with their own rules', () => {
    expect(isPointsShape(samples.polygon)).toBe(true)
    expect(isPointsShape(samples.wall)).toBe(true)
    expect(isPointsShape(samples.rect)).toBe(false)
    expect(isPointsShape(undefined)).toBe(false)
    expect(definitionOf(samples.polygon)).toMatchObject({ closed: true, minPoints: MIN_POINTS.polygon })
    expect(definitionOf(samples.wall)).toMatchObject({ closed: false, minPoints: MIN_POINTS.wall })
  })
  it('keep their own fields when the points change and never leak the id', () => {
    const points = [{ x: 9, y: 9 }, { x: 8, y: 8 }]
    expect(withPoints(samples.wall, points)).toEqual({ type: 'wall', points, thickness: 0.2 })
    expect(withPoints(samples.polygon, points)).toEqual({ type: 'polygon', points })
  })
})

describe('hints', () => {
  it('only point-based shapes have a selected-shape hint', () => {
    expect(definitions.polygon.selectedHint).toBeDefined()
    expect(definitions.wall.selectedHint).toBe(definitions.polygon.selectedHint)
    expect(definitions.rect.selectedHint).toBeUndefined()
  })
  it('point-based tools have a different hint while drawing', () => {
    expect(definitions.polygon.toolHint(true)).not.toBe(definitions.polygon.toolHint(false))
    expect(definitions.wall.toolHint(true)).not.toBe(definitions.wall.toolHint(false))
    expect(definitions.circle.toolHint(true)).toBe(definitions.circle.toolHint(false))
  })
})

describe('status items', () => {
  it.each(types)('%s: are formatted from the same numbers as measure()', (type) => {
    const shape = samples[type]
    const m = measure(shape)
    const text = definitionOf(shape)
      .statusItems(shape)
      .map((i) => i.value)
      .join(' | ')
    const fmt = (n: number) => n.toFixed(2)
    switch (m.kind) {
      case 'rect':
        expect(text).toBe(`${fmt(m.width)} × ${fmt(m.height)} m | ${fmt(m.area)} m²`)
        break
      case 'polygon':
        expect(text).toBe(`${fmt(m.area)} m² | ${fmt(m.perimeter)} m | ${m.vertices}`)
        break
      case 'circle':
        expect(text).toBe(
          `${fmt(m.radius)} m | ${fmt(m.diameter)} m | ${fmt(m.area)} m² | ${fmt(m.circumference)} m`,
        )
        break
      case 'wall':
        expect(text).toBe(`${fmt(m.length)} m | ${m.segments}`)
        break
      case 'text':
        expect(text).toBe(m.text)
        break
    }
  })
})
