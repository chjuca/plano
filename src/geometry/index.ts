import { MAX_TEXT_LENGTH, MIN_POINTS } from '../model'
import type { Point, PointsGeometry, PointsShape, Rect, ShapeGeometry } from '../model'

/** Editing grid step (m) that drawing, moving and resizing snap to. */
export const SNAP_STEP = 0.5
/** Smallest allowed shape side (m). */
export const MIN_SHAPE_SIZE = 0.5

/** Snap to the nearest multiple of `step`; exact halves round up (toward +∞). */
export function snap(value: number, step: number): number {
  const snapped = Math.floor(value / step + 0.5) * step
  return snapped === 0 ? 0 : snapped // avoid -0
}

export function snapPoint(p: Point, step: number): Point {
  return { x: snap(p.x, step), y: snap(p.y, step) }
}

/** Normalized rect spanning two corners, regardless of drag direction. */
export function rectFromPoints(a: Point, b: Point): Rect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  }
}

export function rectArea(r: Pick<Rect, 'width' | 'height'>): number {
  return r.width * r.height
}

export function isEmptyRect(r: Pick<Rect, 'width' | 'height'>): boolean {
  return r.width <= 0 || r.height <= 0
}

/** Snap every edge of a rect to the grid, enforcing a minimum size. */
export function snapRect(r: Rect, step: number, minSize: number): Rect {
  const x = snap(r.x, step)
  const y = snap(r.y, step)
  const right = snap(r.x + r.width, step)
  const bottom = snap(r.y + r.height, step)
  return {
    x,
    y,
    width: Math.max(minSize, right - x),
    height: Math.max(minSize, bottom - y),
  }
}

export interface NodeAttrs extends Rect {
  scaleX: number
  scaleY: number
}

/**
 * Konva node attrs (a transformer leaves the size in `scale`) → snapped rect in meters.
 * Used both live while resizing and when committing on release.
 */
export function rectFromNodeAttrs(n: NodeAttrs, step: number, minSize: number): Rect {
  return snapRect(
    { x: n.x, y: n.y, width: n.width * n.scaleX, height: n.height * n.scaleY },
    step,
    minSize,
  )
}

/**
 * Snap a rect produced by dragging a resize handle. The edges opposite to the dragged handle
 * stay exactly where they were, even at the minimum size or when the pointer overshoots them
 * (the rect then stops at `minSize` against the fixed edge, on the side it started).
 *
 * `anchor` is a Konva transformer anchor name (`top-left`, `middle-right`, ...). With no
 * anchor the rect is simply snapped (top-left origin).
 */
export function snapResizedRect(
  previous: Rect,
  next: Rect,
  anchor: string | null,
  step: number,
  minSize: number,
): Rect {
  if (anchor === null) return snapRect(next, step, minSize)

  const prevLeft = snap(previous.x, step)
  const prevTop = snap(previous.y, step)
  const prevRight = snap(previous.x + previous.width, step)
  const prevBottom = snap(previous.y + previous.height, step)

  const axis = (
    movesStart: boolean,
    movesEnd: boolean,
    prevStart: number,
    prevEnd: number,
    nextStart: number,
    nextEnd: number,
  ): [number, number] => {
    if (movesStart) return [Math.min(snap(nextStart, step), prevEnd - minSize), prevEnd]
    if (movesEnd) return [prevStart, Math.max(snap(nextEnd, step), prevStart + minSize)]
    return [prevStart, prevEnd]
  }

  const [left, right] = axis(
    anchor.includes('left'),
    anchor.includes('right'),
    prevLeft,
    prevRight,
    next.x,
    next.x + next.width,
  )
  const [top, bottom] = axis(
    anchor.includes('top'),
    anchor.includes('bottom'),
    prevTop,
    prevBottom,
    next.y,
    next.y + next.height,
  )
  return { x: left, y: top, width: right - left, height: bottom - top }
}

// ---------------------------------------------------------------------------
// Polygons
// ---------------------------------------------------------------------------

export function pointsEqual(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y
}

/** Shoelace area (absolute value, so winding does not matter). */
export function polygonArea(points: readonly Point[]): number {
  let sum = 0
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length]
    if (q) sum += p.x * q.y - q.x * p.y
  })
  return Math.abs(sum) / 2
}

/** Length of the open path through the points. */
export function polylineLength(points: readonly Point[]): number {
  let total = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (a && b) total += Math.hypot(b.x - a.x, b.y - a.y)
  }
  return total
}

/** Perimeter of the closed polygon. */
export function polygonPerimeter(points: readonly Point[]): number {
  const first = points[0]
  const last = points[points.length - 1]
  if (!first || !last || points.length < 2) return 0
  return polylineLength(points) + Math.hypot(first.x - last.x, first.y - last.y)
}

export function translatePoints(points: readonly Point[], dx: number, dy: number): Point[] {
  return points.map((p) => ({ x: p.x + dx, y: p.y + dy }))
}

export function moveVertex(points: readonly Point[], index: number, to: Point): Point[] {
  return points.map((p, i) => (i === index ? { ...to } : p))
}

/**
 * Append a vertex to a polygon draft. Ignored when it repeats the last vertex or the first
 * one (clicking the first vertex closes the polygon instead).
 */
export function appendDraftPoint(points: readonly Point[], p: Point, allowReturnToFirst = false): Point[] {
  const first = points[0]
  const last = points[points.length - 1]
  if ((last && pointsEqual(last, p)) || (!allowReturnToFirst && first && pointsEqual(first, p))) {
    return [...points]
  }
  return [...points, p]
}

function distinctCount(points: readonly Point[]): number {
  return new Set(points.map((p) => `${p.x},${p.y}`)).size
}

/** A polygon needs at least three distinct vertices. */
export function canClosePolygon(points: readonly Point[]): boolean {
  return distinctCount(points) >= MIN_POINTS.polygon
}

/** A draft can be finished with enough distinct points (3 for a polygon, 2 for a wall). */
export function canFinishDraft(kind: 'polygon' | 'wall', points: readonly Point[]): boolean {
  return distinctCount(points) >= MIN_POINTS[kind]
}

/** The same shape with new points (keeps the wall thickness). */
export function withPoints(shape: PointsShape | PointsGeometry, points: Point[]): PointsGeometry {
  return shape.type === 'wall'
    ? { type: 'wall', points, thickness: shape.thickness }
    : { type: 'polygon', points }
}

export interface EdgeMidpoint {
  /** Edge from points[edge] to points[(edge + 1) % n]. */
  edge: number
  /** Snapped midpoint. */
  at: Point
}

/**
 * Snapped midpoints at which a vertex can be inserted. Edges whose snapped midpoint would
 * land on one of their own endpoints (e.g. a 0.5 m edge) get none.
 */
export function edgeMidpoints(points: readonly Point[], closed: boolean, step: number): EdgeMidpoint[] {
  const edges = closed ? points.length : points.length - 1
  const result: EdgeMidpoint[] = []
  for (let edge = 0; edge < edges; edge++) {
    const a = points[edge]
    const b = points[(edge + 1) % points.length]
    if (!a || !b) continue
    const at = snapPoint({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, step)
    if (!pointsEqual(at, a) && !pointsEqual(at, b)) result.push({ edge, at })
  }
  return result
}

/** Insert a vertex at the snapped midpoint of `edge`; null when that edge has no midpoint handle. */
export function insertVertexAtEdge(
  points: readonly Point[],
  edge: number,
  closed: boolean,
  step: number,
): { points: Point[]; index: number } | null {
  const mid = edgeMidpoints(points, closed, step).find((m) => m.edge === edge)
  if (!mid) return null
  const index = edge + 1
  return { points: [...points.slice(0, index), mid.at, ...points.slice(index)], index }
}

/** Remove one vertex; null when the index is invalid or the shape would drop below `minPoints`. */
export function removeVertexAt(points: readonly Point[], index: number, minPoints: number): Point[] | null {
  if (index < 0 || index >= points.length || points.length <= minPoints) return null
  return points.filter((_, i) => i !== index)
}

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

export type TextEditOutcome =
  | { type: 'commit'; text: string }
  /** Nothing is created or changed. */
  | { type: 'cancel' }

/**
 * Decide what finishing an inline text edit does. `existing` is the current text when editing
 * an existing label, or null when creating one. Enter and blur behave the same; Escape cancels.
 * An empty value cancels a new label and keeps the old text of an existing one; an unchanged
 * value changes nothing.
 */
export function resolveTextEdit(raw: string, trigger: 'commit' | 'escape', existing: string | null): TextEditOutcome {
  if (trigger === 'escape') return { type: 'cancel' }
  const text = raw.trim().slice(0, MAX_TEXT_LENGTH).trim()
  if (text === '') return { type: 'cancel' }
  if (existing !== null && text === existing) return { type: 'cancel' }
  return { type: 'commit', text }
}


// ---------------------------------------------------------------------------
// Circles
// ---------------------------------------------------------------------------

export function circleArea(radius: number): number {
  return Math.PI * radius * radius
}

export function circleCircumference(radius: number): number {
  return 2 * Math.PI * radius
}

/** Distance from `center` to `point`, snapped to the grid step. */
export function snapRadius(center: Point, point: Point, step: number): number {
  return snap(Math.hypot(point.x - center.x, point.y - center.y), step)
}

// ---------------------------------------------------------------------------
// Measurements
// ---------------------------------------------------------------------------

export type Measurement =
  | { kind: 'rect'; width: number; height: number; area: number }
  | { kind: 'polygon'; area: number; perimeter: number; vertices: number }
  | { kind: 'circle'; radius: number; diameter: number; area: number; circumference: number }
  | { kind: 'wall'; length: number; segments: number }
  | { kind: 'text'; text: string }

/** What the status bar shows for a shape (or an in-progress gesture). */
export function measure(g: ShapeGeometry): Measurement {
  switch (g.type) {
    case 'rect':
      return { kind: 'rect', width: g.width, height: g.height, area: rectArea(g) }
    case 'polygon':
      return {
        kind: 'polygon',
        area: polygonArea(g.points),
        perimeter: polygonPerimeter(g.points),
        vertices: g.points.length,
      }
    case 'circle':
      return {
        kind: 'circle',
        radius: g.radius,
        diameter: g.radius * 2,
        area: circleArea(g.radius),
        circumference: circleCircumference(g.radius),
      }
    case 'wall':
      return { kind: 'wall', length: polylineLength(g.points), segments: Math.max(0, g.points.length - 1) }
    case 'text':
      return { kind: 'text', text: g.text }
  }
}

export interface DraftMeasurement {
  vertices: number
  /** Length of the path placed so far. */
  length: number
  /** Area as if closed; only with 3 or more points. */
  area: number | null
}

export function measureDraft(points: readonly Point[]): DraftMeasurement {
  return {
    vertices: points.length,
    length: polylineLength(points),
    area: points.length >= 3 ? polygonArea(points) : null,
  }
}
