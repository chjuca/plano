import type { Point, PointsShape, Shape, ShapeGeometry } from '../model'

/** Axis-aligned box in meters. */
export interface WorldBounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

/** One "label: value" cell of the status bar. */
export interface StatusItem {
  label: string
  value: string
}

export type Measurement =
  | { kind: 'rect'; width: number; height: number; area: number }
  | { kind: 'polygon'; area: number; perimeter: number; vertices: number }
  | { kind: 'circle'; radius: number; diameter: number; area: number; circumference: number }
  | { kind: 'wall'; length: number; segments: number }
  | { kind: 'text'; text: string }

/** The geometry of a shape (no id): a new shape, or an in-progress gesture. */
export type GeometryOf<S extends Shape> = S extends Shape ? Omit<S, 'id'> : never

/**
 * Everything the app needs to know about one kind of shape, apart from how it is drawn on the
 * canvas (see the component registry next to `ShapeNodes`). All members are pure.
 */
export interface ShapeDefinition<S extends Shape> {
  /** Hint line while this shape's tool is active (`drawing`: a point-by-point draft has points). */
  toolHint(drawing: boolean): string
  /** Hint line while a shape of this type is selected with the Select tool, if it has its own. */
  selectedHint?: string
  bounds(shape: GeometryOf<S>): WorldBounds
  measure(shape: GeometryOf<S>): Measurement
  /** Status-bar cells for the shape (or its live geometry). */
  statusItems(shape: GeometryOf<S>): StatusItem[]
  /** One SVG element for the print-friendly export. */
  toSvg(shape: GeometryOf<S>): string
  /** Validate the fields of an untrusted object of this type (the id is checked by the caller). */
  parse(raw: Record<string, unknown>): GeometryOf<S> | null
}

/** Shapes defined by a list of points (polygon, wall): vertex editing is shared. */
export interface PointsShapeDefinition<S extends PointsShape> extends ShapeDefinition<S> {
  /** Closed ring (polygon) or open polyline (wall). */
  closed: boolean
  minPoints: number
  /** The same geometry with new points (keeps the other fields, e.g. a wall's thickness). */
  withPoints(shape: GeometryOf<S>, points: Point[]): GeometryOf<S>
}

export type DefinitionFor<S extends Shape> = [S] extends [PointsShape]
  ? PointsShapeDefinition<S>
  : ShapeDefinition<S>

/** The shape of the given geometry's type (works for a single type or a union of them). */
export type ShapeOf<G extends ShapeGeometry> = Extract<Shape, { type: G['type'] }>
