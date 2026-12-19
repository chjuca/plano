import { describe, expect, it } from 'vitest'
import {
  DOCUMENT_KEY,
  ONBOARDING_KEY,
  hasSeenOnboarding,
  loadDocument,
  markOnboardingDone,
  saveDocument,
  type KeyValueStorage,
} from './index'

function fakeStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => {
      data[k] = v
    },
  }
}

const throwing: KeyValueStorage = {
  getItem: () => {
    throw new Error('denied')
  },
  setItem: () => {
    throw new Error('denied')
  },
}

describe('onboarding storage', () => {
  it('is a first visit when nothing is stored', () => {
    expect(hasSeenOnboarding(fakeStorage())).toBe(false)
  })
  it('remembers a finished or skipped tutorial under the versioned key', () => {
    const s = fakeStorage()
    markOnboardingDone(s)
    expect(s.data).toEqual({ 'plano:onboarding:v1': 'done' })
    expect(ONBOARDING_KEY).toBe('plano:onboarding:v1')
    expect(hasSeenOnboarding(s)).toBe(true)
  })
  it('treats other values as not seen', () => {
    expect(hasSeenOnboarding(fakeStorage({ [ONBOARDING_KEY]: 'nope' }))).toBe(false)
  })
  it('does not throw when storage throws, and counts as not seen', () => {
    expect(hasSeenOnboarding(throwing)).toBe(false)
    expect(() => markOnboardingDone(throwing)).not.toThrow()
  })
  it('works without any storage', () => {
    expect(hasSeenOnboarding(null)).toBe(false)
    expect(() => markOnboardingDone(null)).not.toThrow()
  })
})

const plan = { version: 1 as const, shapes: [{ id: 'a', type: 'circle' as const, cx: 1, cy: 1, radius: 2 }] }

describe('document storage', () => {
  it('round-trips a plan under plano:document:v1', () => {
    const s = fakeStorage()
    expect(saveDocument(s, plan)).toBe(true)
    expect(DOCUMENT_KEY).toBe('plano:document:v1')
    expect(JSON.parse(s.data[DOCUMENT_KEY] ?? '')).toEqual(plan)
    expect(loadDocument(s)).toEqual(plan)
  })
  it('loads an empty plan when nothing is saved', () => {
    expect(loadDocument(fakeStorage())).toEqual({ version: 1, shapes: [] })
  })
  it('loads an empty plan from corrupt JSON or an invalid document without throwing', () => {
    expect(loadDocument(fakeStorage({ [DOCUMENT_KEY]: '{not json' }))).toEqual({ version: 1, shapes: [] })
    expect(loadDocument(fakeStorage({ [DOCUMENT_KEY]: '{"version":9,"shapes":[]}' }))).toEqual({ version: 1, shapes: [] })
  })
  it('keeps the valid shapes of a partly invalid save', () => {
    const raw = JSON.stringify({ version: 1, shapes: [plan.shapes[0], { id: 'bad', type: 'rect' }] })
    expect(loadDocument(fakeStorage({ [DOCUMENT_KEY]: raw }))).toEqual(plan)
  })
  it('never throws when storage throws or is missing', () => {
    expect(loadDocument(throwing)).toEqual({ version: 1, shapes: [] })
    expect(saveDocument(throwing, plan)).toBe(false)
    expect(loadDocument(null)).toEqual({ version: 1, shapes: [] })
    expect(saveDocument(null, plan)).toBe(false)
  })
})
