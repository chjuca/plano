import type { PlanDocument } from './types'

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => deepEqual(item, b[i]))
  }
  const ra = a as Record<string, unknown>
  const rb = b as Record<string, unknown>
  const keys = Object.keys(ra)
  return keys.length === Object.keys(rb).length && keys.every((k) => k in rb && deepEqual(ra[k], rb[k]))
}

/** Structural equality of two plans (same shapes, in the same order, with the same values). */
export function isSameDocument(a: PlanDocument, b: PlanDocument): boolean {
  return a === b || (a.version === b.version && deepEqual(a.shapes, b.shapes))
}
