import type { PlanDocument, Shape } from '../model'
import { parseShapeGeometry } from '../shapes'

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Validate one shape: a non-empty string id plus the fields of its type; unknown fields are dropped. */
function parseShape(v: unknown): Shape | null {
  if (!isRecord(v) || typeof v.id !== 'string' || v.id === '') return null
  const geometry = parseShapeGeometry(v)
  return geometry ? { id: v.id, ...geometry } : null
}

/**
 * Validate untrusted data (e.g. parsed localStorage JSON) as a plan. Wrong version or shape → null.
 * Invalid shapes and repeated ids are dropped, valid ones kept; unknown fields are ignored.
 */
export function parseDocument(value: unknown): PlanDocument | null {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.shapes)) return null
  const seen = new Set<string>()
  const shapes: Shape[] = []
  for (const raw of value.shapes) {
    const shape = parseShape(raw)
    if (!shape || seen.has(shape.id)) continue
    seen.add(shape.id)
    shapes.push(shape)
  }
  return { version: 1, shapes }
}
