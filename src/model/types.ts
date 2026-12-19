/** All lengths are in meters. */
export interface RectShape {
  id: string
  type: 'rect'
  /** Top-left corner. */
  x: number
  y: number
  width: number
  height: number
}

export interface Point {
  x: number
  y: number
}

/** Closed polygon, vertices in absolute meters (at least 3). */
export interface PolygonShape {
  id: string
  type: 'polygon'
  points: Point[]
}

export interface CircleShape {
  id: string
  type: 'circle'
  cx: number
  cy: number
  radius: number
}

/** Discriminated union on `type`; extend with more shape kinds in later phases. */
export type Shape = RectShape | PolygonShape | CircleShape

/** A shape's geometry without its id (a new shape, or an in-progress gesture). */
export type ShapeGeometry = Shape extends infer S ? (S extends Shape ? Omit<S, 'id'> : never) : never

export interface PlanDocument {
  version: 1
  shapes: Shape[]
}

export type Tool = 'select' | 'rect' | 'polygon' | 'circle' | 'hand'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}
