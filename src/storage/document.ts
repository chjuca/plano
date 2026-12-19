import { MAX_TEXT_LENGTH, MIN_POINTS, type PlanDocument, type Point, type Shape } from '../model'

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isPositive = (v: unknown): v is number => isNum(v) && v > 0

function parsePoints(v: unknown, min: number): Point[] | null {
  if (!Array.isArray(v) || v.length < min) return null
  const points: Point[] = []
  for (const p of v) {
    if (!isRecord(p) || !isNum(p.x) || !isNum(p.y)) return null
    points.push({ x: p.x, y: p.y })
  }
  return points
}

/** Validate one shape field by field; only the known fields are kept. */
function parseShape(v: unknown): Shape | null {
  if (!isRecord(v) || typeof v.id !== 'string' || v.id === '') return null
  const id = v.id
  switch (v.type) {
    case 'rect':
      return isNum(v.x) && isNum(v.y) && isPositive(v.width) && isPositive(v.height)
        ? { id, type: 'rect', x: v.x, y: v.y, width: v.width, height: v.height }
        : null
    case 'polygon': {
      const points = parsePoints(v.points, MIN_POINTS.polygon)
      return points ? { id, type: 'polygon', points } : null
    }
    case 'wall': {
      const points = parsePoints(v.points, MIN_POINTS.wall)
      return points && isPositive(v.thickness) ? { id, type: 'wall', points, thickness: v.thickness } : null
    }
    case 'circle':
      return isNum(v.cx) && isNum(v.cy) && isPositive(v.radius)
        ? { id, type: 'circle', cx: v.cx, cy: v.cy, radius: v.radius }
        : null
    case 'text':
      return isNum(v.x) &&
        isNum(v.y) &&
        typeof v.text === 'string' &&
        v.text.trim() !== '' &&
        v.text.length <= MAX_TEXT_LENGTH &&
        isPositive(v.size)
        ? { id, type: 'text', x: v.x, y: v.y, text: v.text, size: v.size }
        : null
    default:
      return null
  }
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
