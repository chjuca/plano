import type { PlanDocument } from '../model'
import { parseDocument } from './document'

/** The subset of the Web Storage API the app uses; injectable so it can be faked in tests. */
export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export const ONBOARDING_KEY = 'plano:onboarding:v1'
const ONBOARDING_DONE = 'done'

/** The browser's localStorage, or null when unavailable (access itself can throw in private mode). */
export function browserStorage(): KeyValueStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** True only when the tutorial was finished or skipped before. Storage errors count as "not seen". */
export function hasSeenOnboarding(storage: KeyValueStorage | null): boolean {
  if (!storage) return false
  try {
    return storage.getItem(ONBOARDING_KEY) === ONBOARDING_DONE
  } catch {
    return false
  }
}

/** Remember that the tutorial was finished or skipped. Never throws. */
export function markOnboardingDone(storage: KeyValueStorage | null): void {
  if (!storage) return
  try {
    storage.setItem(ONBOARDING_KEY, ONBOARDING_DONE)
  } catch {
    // Storage full or blocked: the tutorial will simply show again next visit.
  }
}

export const DOCUMENT_KEY = 'plano:document:v1'

/** Load the saved plan. Missing, unreadable or corrupt data yields an empty plan; never throws. */
export function loadDocument(storage: KeyValueStorage | null): PlanDocument {
  const empty: PlanDocument = { version: 1, shapes: [] }
  if (!storage) return empty
  try {
    const raw = storage.getItem(DOCUMENT_KEY)
    if (raw === null) return empty
    return parseDocument(JSON.parse(raw)) ?? empty
  } catch {
    return empty
  }
}

/** Write the plan. Returns false (never throws) when storage is unavailable or full. */
export function saveDocument(storage: KeyValueStorage | null, document: PlanDocument): boolean {
  if (!storage) return false
  try {
    storage.setItem(DOCUMENT_KEY, JSON.stringify(document))
    return true
  } catch {
    return false
  }
}
