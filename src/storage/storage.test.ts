import { describe, expect, it } from 'vitest'
import { ONBOARDING_KEY, hasSeenOnboarding, markOnboardingDone, type KeyValueStorage } from './index'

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
