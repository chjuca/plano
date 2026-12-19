import { describe, expect, it } from 'vitest'
import { HISTORY_LIMIT, canRedo, canUndo, createHistory, push, redo, undo } from './index'

const a = { n: 1 }
const b = { n: 2 }
const c = { n: 3 }

describe('history', () => {
  it('starts empty with the given present', () => {
    const h = createHistory(a)
    expect(h).toEqual({ past: [], present: a, future: [] })
    expect(canUndo(h)).toBe(false)
    expect(canRedo(h)).toBe(false)
  })
  it('push records the previous present and keeps references (no copies)', () => {
    const h = push(createHistory(a), b)
    expect(h.present).toBe(b)
    expect(h.past[0]).toBe(a)
    expect(canUndo(h)).toBe(true)
  })
  it('ignores pushing the same reference', () => {
    const h = createHistory(a)
    expect(push(h, a)).toBe(h)
  })
  it('undo and redo walk the stacks', () => {
    let h = push(push(createHistory(a), b), c)
    h = undo(h)
    expect(h.present).toBe(b)
    h = undo(h)
    expect(h.present).toBe(a)
    expect(canUndo(h)).toBe(false)
    expect(canRedo(h)).toBe(true)
    h = redo(h)
    expect(h.present).toBe(b)
    h = redo(h)
    expect(h.present).toBe(c)
    expect(canRedo(h)).toBe(false)
  })
  it('undo/redo with nothing to do return the same history', () => {
    const h = createHistory(a)
    expect(undo(h)).toBe(h)
    expect(redo(h)).toBe(h)
  })
  it('pushing after an undo clears the redo stack', () => {
    let h = push(push(createHistory(a), b), c)
    h = undo(h)
    expect(canRedo(h)).toBe(true)
    h = push(h, { n: 4 })
    expect(h.future).toEqual([])
    expect(h.past).toEqual([a, b])
  })
  it('caps the past at the limit, dropping the oldest', () => {
    let h = createHistory(0)
    for (let i = 1; i <= HISTORY_LIMIT + 20; i++) h = push(h, i)
    expect(h.past).toHaveLength(HISTORY_LIMIT)
    expect(h.past[0]).toBe(20)
    expect(h.present).toBe(HISTORY_LIMIT + 20)
  })
  it('honours a custom limit', () => {
    let h = createHistory(0)
    for (let i = 1; i <= 5; i++) h = push(h, i, 2)
    expect(h.past).toEqual([3, 4])
  })
})
