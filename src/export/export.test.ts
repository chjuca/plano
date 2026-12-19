import { describe, expect, it } from 'vitest'
import type { CircleShape, PlanDocument, PolygonShape, RectShape, TextShape, WallShape } from '../model'
import {
  MAX_IMPORT_BYTES,
  MAX_PNG_SIDE,
  documentBounds,
  escapeXml,
  exportFileName,
  importMessage,
  interpretImport,
  isTooLarge,
  pngDimensions,
  serializePlan,
  svgSize,
  toSvg,
} from './index'

const rect: RectShape = { id: 'r', type: 'rect', x: 1, y: 2, width: 3, height: 4 }
const circle: CircleShape = { id: 'c', type: 'circle', cx: 10, cy: 10, radius: 2 }
const wall: WallShape = {
  id: 'w',
  type: 'wall',
  thickness: 0.4,
  points: [{ x: 0, y: 0 }, { x: 5, y: 0 }],
}
const poly: PolygonShape = {
  id: 'p',
  type: 'polygon',
  points: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }],
}
const text: TextShape = { id: 't', type: 'text', x: 3, y: 3, text: 'Kitchen', size: 0.5 }
const doc = (...shapes: PlanDocument['shapes']): PlanDocument => ({ version: 1, shapes })

describe('documentBounds', () => {
  it('is null for an empty plan', () => {
    expect(documentBounds(doc())).toBeNull()
  })
  it('wraps a rect and a circle', () => {
    expect(documentBounds(doc(rect, circle))).toEqual({ minX: 1, minY: 2, maxX: 12, maxY: 12 })
  })
  it('includes half the wall thickness on every side', () => {
    expect(documentBounds(doc(wall))).toEqual({ minX: -0.2, minY: -0.2, maxX: 5.2, maxY: 0.2 })
  })
  it('wraps a polygon', () => {
    expect(documentBounds(doc(poly))).toEqual({ minX: 0, minY: 0, maxX: 2, maxY: 2 })
  })
  it('estimates the width of a label from its length and size', () => {
    const b = documentBounds(doc(text))
    expect(b?.minX).toBe(3)
    expect(b?.maxX).toBeCloseTo(3 + 7 * 0.5 * 0.6, 10)
    expect(b?.maxY).toBeCloseTo(3.5, 10)
  })
})

describe('escapeXml', () => {
  it('escapes the five XML special characters', () => {
    expect(escapeXml(`<a href="x">&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&apos;&lt;/a&gt;')
  })
})

describe('toSvg', () => {
  it('draws one element per shape, each with its type', () => {
    const svg = toSvg(doc(rect, circle, wall, poly, text))
    for (const t of ['rect', 'circle', 'wall', 'polygon', 'text']) {
      expect(svg.match(new RegExp(`data-type="${t}"`, 'g'))).toHaveLength(1)
    }
  })
  it('uses a viewBox in meters with 0.5 m padding and a white background', () => {
    const svg = toSvg(doc(rect))
    expect(svg).toContain('viewBox="0.5 1.5 4 5"')
    expect(svg).toContain('fill="#ffffff"')
    expect(svg).toContain('width="400" height="500"')
  })
  it('draws a wall with its real thickness and a label with its size', () => {
    const svg = toSvg(doc(wall, text))
    expect(svg).toContain('stroke-width="0.4"')
    expect(svg).toContain('font-size="0.5"')
  })
  it('escapes label text', () => {
    const evil = { ...text, text: `<script>alert("x")</script> & 'y'` }
    const svg = toSvg(doc(evil))
    expect(svg).not.toContain('<script')
    expect(svg).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &apos;y&apos;')
  })
  it('contains no scripts, event attributes or external references', () => {
    const svg = toSvg(doc(rect, circle, wall, poly, { ...text, text: 'onload=x' }))
    expect(svg).not.toMatch(/<script/i)
    expect(svg).not.toMatch(/\son\w+=/i)
    expect(svg).not.toMatch(/href=|xlink|<image|<use|<foreignObject|url\(/i)
    expect(svg.match(/https?:\/\//g)).toEqual(['http://'])
  })
  it('is well-formed for an empty plan too', () => {
    expect(toSvg(doc())).toContain('<svg')
  })
})

describe('pngDimensions', () => {
  it('is 100 px per meter', () => {
    expect(pngDimensions({ width: 4, height: 5 })).toEqual({ width: 400, height: 500 })
  })
  it('caps the longest side at 4096 keeping the aspect ratio', () => {
    const d = pngDimensions({ width: 100, height: 50 })
    expect(d.width).toBe(MAX_PNG_SIDE)
    expect(d.height).toBe(2048)
  })
  it('works from svgSize', () => {
    expect(pngDimensions(svgSize(doc(rect)))).toEqual({ width: 400, height: 500 })
  })
})

describe('serializePlan', () => {
  it('writes pretty JSON of exactly version and shapes', () => {
    const d = { version: 1 as const, shapes: [rect], extra: 'x' } as PlanDocument
    const json = serializePlan(d)
    expect(JSON.parse(json)).toEqual({ version: 1, shapes: [rect] })
    expect(json).toContain('\n  "version": 1')
  })
})

describe('exportFileName', () => {
  it('uses the injected date with zero padding', () => {
    expect(exportFileName('png', new Date(2026, 0, 5))).toBe('plano-2026-01-05.png')
    expect(exportFileName('svg', new Date(2026, 11, 19))).toBe('plano-2026-12-19.svg')
    expect(exportFileName('json', new Date(2026, 8, 30))).toBe('plano-2026-09-30.json')
  })
})

describe('interpretImport', () => {
  it('accepts a valid plan', () => {
    const r = interpretImport(JSON.stringify(doc(rect, circle)))
    expect(r).toEqual({ ok: true, document: doc(rect, circle), skipped: 0 })
  })
  it('counts the entries it dropped', () => {
    const r = interpretImport(JSON.stringify({ version: 1, shapes: [rect, { id: 'x', type: 'blob' }, { ...circle, id: 'r' }] }))
    expect(r.ok && r.document.shapes).toEqual([rect])
    expect(r.ok && r.skipped).toBe(2)
  })
  it('rejects text that is not JSON', () => {
    expect(interpretImport('{nope')).toEqual({ ok: false, reason: 'not-json' })
    expect(interpretImport('')).toEqual({ ok: false, reason: 'not-json' })
  })
  it('rejects JSON that is not a plan', () => {
    for (const bad of ['{"hello":1}', '[]', '3', 'null', '{"version":2,"shapes":[]}']) {
      expect(interpretImport(bad)).toEqual({ ok: false, reason: 'not-a-plan' })
    }
  })
  it('rejects plans with no usable shapes', () => {
    expect(interpretImport('{"version":1,"shapes":[]}')).toEqual({ ok: false, reason: 'empty' })
    expect(interpretImport('{"version":1,"shapes":[{"id":"a","type":"rect"}]}')).toEqual({ ok: false, reason: 'empty' })
  })
})

describe('importMessage', () => {
  it('describes a success, with the singular and the skipped count', () => {
    expect(importMessage({ ok: true, document: doc(rect, circle), skipped: 0 })).toEqual({
      kind: 'success',
      text: 'Imported 2 shapes',
    })
    expect(importMessage({ ok: true, document: doc(rect), skipped: 0 }).text).toBe('Imported 1 shape')
    expect(importMessage({ ok: true, document: doc(rect, circle, wall), skipped: 2 }).text).toBe(
      'Imported 3 shapes, 2 skipped',
    )
  })
  it('describes each error', () => {
    const msg = (reason: 'not-json' | 'not-a-plan' | 'empty' | 'too-large') => importMessage({ ok: false, reason })
    expect(msg('not-json')).toEqual({ kind: 'error', text: 'That file is not valid JSON' })
    expect(msg('not-a-plan').text).toBe('That file is not a Plano plan')
    expect(msg('empty').text).toBe('That plan has no shapes')
    expect(msg('too-large').text).toBe('That file is too large')
  })
})

describe('isTooLarge', () => {
  it('allows up to 2 MB', () => {
    expect(isTooLarge(MAX_IMPORT_BYTES)).toBe(false)
    expect(isTooLarge(MAX_IMPORT_BYTES + 1)).toBe(true)
  })
})
