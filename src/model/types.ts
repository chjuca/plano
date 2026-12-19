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

/** Open polyline (at least 2 points), drawn with a real thickness in meters. */
export interface WallShape {
  id: string
  type: 'wall'
  points: Point[]
  thickness: number
}

/** Label anchored at its top-left corner; `size` is the letter height in meters. */
export interface TextShape {
  id: string
  type: 'text'
  x: number
  y: number
  text: string
  size: number
}

/** Discriminated union on `type`; extend with more shape kinds in later phases. */
export type Shape = RectShape | PolygonShape | CircleShape | WallShape | TextShape

/** A shape's geometry without its id (a new shape, or an in-progress gesture). */
export type ShapeGeometry = Shape extends infer S ? (S extends Shape ? Omit<S, 'id'> : never) : never

export interface PlanDocument {
  version: 1
  shapes: Shape[]
}

export type Tool = 'select' | 'rect' | 'polygon' | 'circle' | 'wall' | 'text' | 'hand'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

/** Shapes defined by a list of points. */
export type PointsShape = PolygonShape | WallShape

/** Geometry (no id) of a point-based shape. */
export type PointsGeometry = Extract<ShapeGeometry, { type: 'polygon' | 'wall' }>
