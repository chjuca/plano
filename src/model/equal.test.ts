import { describe, expect, it } from 'vitest'
import { isSameDocument } from './equal'
import type { PlanDocument } from './types'

const doc = (shapes: PlanDocument['shapes']): PlanDocument => ({ version: 1, shapes })
const rect = { id: 'r', type: 'rect', x: 1, y: 2, width: 3, height: 4 } as const
const poly = { id: 'p', type: 'polygon', points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }] } as const

describe('isSameDocument', () => {
  it('is true for the same reference and for equal copies', () => {
    const d = doc([rect])
    expect(isSameDocument(d, d)).toBe(true)
    expect(isSameDocument(doc([{ ...rect }]), doc([{ ...rect }]))).toBe(true)
    expect(isSameDocument(doc([{ ...poly, points: [...poly.points] }]), doc([poly as never]))).toBe(true)
  })
  it('detects a changed value', () => {
    expect(isSameDocument(doc([rect]), doc([{ ...rect, x: 1.5 }]))).toBe(false)
  })
  it('detects a changed nested point', () => {
    const moved = { ...poly, points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 2 }] }
    expect(isSameDocument(doc([poly as never]), doc([moved]))).toBe(false)
  })
  it('detects added, removed or reordered shapes', () => {
    const circle = { id: 'c', type: 'circle', cx: 0, cy: 0, radius: 1 } as const
    expect(isSameDocument(doc([rect]), doc([rect, circle]))).toBe(false)
    expect(isSameDocument(doc([rect, circle]), doc([circle, rect]))).toBe(false)
    expect(isSameDocument(doc([]), doc([]))).toBe(true)
  })
})
