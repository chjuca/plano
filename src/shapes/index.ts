import type { Point, PointsGeometry, PointsShape, Shape, ShapeGeometry, ShapeType } from '../model'
import { circleDefinition } from './circle'
import { polygonDefinition } from './polygon'
import { rectDefinition } from './rect'
import { textDefinition } from './text'
import type { DefinitionFor, Measurement, ShapeDefinition, ShapeOf } from './types'
import { wallDefinition } from './wall'

export type {
  DefinitionFor,
  GeometryOf,
  Measurement,
  PointsShapeDefinition,
  ShapeDefinition,
  ShapeOf,
  StatusItem,
  WorldBounds,
} from './types'
export { escapeXml } from './util'

/**
 * One definition per shape type. The mapped type gives every key its own shape type and makes a
 * missing entry a compile error, so adding a shape means one definition file and one line here.
 */
export const definitions: { [K in ShapeType]: DefinitionFor<Extract<Shape, { type: K }>> } = {
  rect: rectDefinition,
  polygon: polygonDefinition,
  circle: circleDefinition,
  wall: wallDefinition,
  text: textDefinition,
}

/**
 * The definition for a shape or a shape geometry. Dispatch is by `type`, which the registry's
 * mapped type guarantees lines up with the result type: that is the one cast in this module.
 */
export function definitionOf<G extends ShapeGeometry>(shape: G): DefinitionFor<ShapeOf<G>> {
  return definitions[shape.type] as unknown as DefinitionFor<ShapeOf<G>>
}

export function isShapeType(value: unknown): value is ShapeType {
  return typeof value === 'string' && Object.hasOwn(definitions, value)
}

/** Shapes made of points (polygon, wall). */
export function isPointsShape(shape: Shape | undefined): shape is PointsShape {
  return shape !== undefined && 'points' in shape
}

/** What the status bar measures for a shape (or an in-progress gesture). */
export function measure(geometry: ShapeGeometry): Measurement {
  return definitionOf(geometry).measure(geometry)
}

/** The same point-based geometry with new points (keeps the other fields, e.g. a wall's thickness). */
export function withPoints(shape: PointsGeometry, points: Point[]): PointsGeometry {
  return definitionOf(shape).withPoints(shape, points)
}

/**
 * Validate an untrusted object as a shape geometry of its declared type; null when the type is
 * unknown or any field is invalid. (The id is checked by the caller.)
 */
export function parseShapeGeometry(raw: Record<string, unknown>): ShapeGeometry | null {
  if (!isShapeType(raw.type)) return null
  return (definitions[raw.type] as ShapeDefinition<Shape>).parse(raw)
}
