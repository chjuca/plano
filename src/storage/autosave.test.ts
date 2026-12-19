import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PlanDocument } from '../model'
import { createAutosave } from './autosave'
import { DOCUMENT_KEY, type KeyValueStorage } from './index'
import type { SaveState } from './status'

const docA: PlanDocument = { version: 1, shapes: [] }
const docB: PlanDocument = { version: 1, shapes: [{ id: 'a', type: 'circle', cx: 0, cy: 0, radius: 1 }] }

function setup(storage: KeyValueStorage | null) {
  let current = docA
  const statuses: SaveState[] = []
  const autosave = createAutosave({
    storage,
    getDocument: () => current,
    onStatus: (s) => statuses.push(s),
  })
  return { autosave, statuses, set: (d: PlanDocument) => (current = d) }
}

function memory() {
  const data: Record<string, string> = {}
  const writes: string[] = []
  const storage: KeyValueStorage = {
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => {
      data[k] = v
      writes.push(v)
    },
  }
  return { storage, data, writes }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('createAutosave', () => {
  it('shows "saving" at once and writes once, 300 ms after the last change', () => {
    const m = memory()
    const { autosave, statuses, set } = setup(m.storage)
    autosave.notify()
    vi.advanceTimersByTime(200)
    set(docB)
    autosave.notify()
    vi.advanceTimersByTime(299)
    expect(m.writes).toHaveLength(0)
    vi.advanceTimersByTime(1)
    expect(m.writes).toHaveLength(1)
    expect(JSON.parse(m.data[DOCUMENT_KEY] ?? '')).toEqual(docB)
    expect(statuses).toEqual(['saving', 'saving', 'saved'])
  })
  it('flush writes a pending change immediately, once', () => {
    const m = memory()
    const { autosave, statuses, set } = setup(m.storage)
    set(docB)
    autosave.notify()
    autosave.flush()
    expect(m.writes).toHaveLength(1)
    expect(statuses.at(-1)).toBe('saved')
    vi.advanceTimersByTime(1000)
    expect(m.writes).toHaveLength(1)
  })
  it('flush with nothing pending does nothing', () => {
    const m = memory()
    const { autosave, statuses } = setup(m.storage)
    autosave.flush()
    expect(m.writes).toHaveLength(0)
    expect(statuses).toEqual([])
  })
  it('reports a failed write and never throws', () => {
    const failing: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota')
      },
    }
    const { autosave, statuses } = setup(failing)
    autosave.notify()
    expect(() => vi.advanceTimersByTime(300)).not.toThrow()
    expect(statuses.at(-1)).toBe('failed')
  })
  it('reports failure without storage', () => {
    const { autosave, statuses } = setup(null)
    autosave.notify()
    vi.advanceTimersByTime(300)
    expect(statuses.at(-1)).toBe('failed')
  })
  it('recovers to "saved" after a failure once a write succeeds', () => {
    let fail = true
    const data: Record<string, string> = {}
    const flaky: KeyValueStorage = {
      getItem: (k) => data[k] ?? null,
      setItem: (k, v) => {
        if (fail) throw new Error('full')
        data[k] = v
      },
    }
    const { autosave, statuses } = setup(flaky)
    autosave.notify()
    vi.advanceTimersByTime(300)
    fail = false
    autosave.notify()
    vi.advanceTimersByTime(300)
    expect(statuses.at(-1)).toBe('saved')
  })
  it('dispose cancels a pending write', () => {
    const m = memory()
    const { autosave } = setup(m.storage)
    autosave.notify()
    autosave.dispose()
    vi.advanceTimersByTime(1000)
    expect(m.writes).toHaveLength(0)
  })
})
