import type { ComponentType } from 'react'
import type { Shape, ShapeType } from '../model'
import {
  CircleHandle,
  CircleNode,
  PointsHandles,
  PolygonNode,
  RectNode,
  TextNode,
  WallNode,
  type ShapeHandlesProps,
  type ShapeNodeProps,
} from './ShapeNodes'

/** How one kind of shape is drawn on the canvas (the pure behaviour is in `src/shapes`). */
export interface ShapeComponents<S extends Shape> {
  Node: ComponentType<ShapeNodeProps<S>>
  /** Edit handles shown while the shape is selected (vertices, radius…). */
  Handles?: ComponentType<ShapeHandlesProps<S>>
}

/** One entry per shape type; a missing entry is a compile error. */
const components: { [K in ShapeType]: ShapeComponents<Extract<Shape, { type: K }>> } = {
  rect: { Node: RectNode },
  polygon: { Node: PolygonNode, Handles: PointsHandles },
  circle: { Node: CircleNode, Handles: CircleHandle },
  wall: { Node: WallNode, Handles: PointsHandles },
  text: { Node: TextNode },
}

/** The components for a shape. Dispatch is by `type`; the cast is the one place that relies on it. */
export function componentsOf<S extends Shape>(shape: S): ShapeComponents<S> {
  return components[shape.type] as unknown as ShapeComponents<S>
}
