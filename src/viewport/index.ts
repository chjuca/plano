import { snapResizedRect } from '../geometry'
import type { Point, Rect } from '../model'

/** screen = world * scale + offset (scale in px per meter). */
export interface Viewport {
  scale: number
  offsetX: number
  offsetY: number
}

export interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export interface GridLine {
  /** Position in meters along the line's axis. */
  position: number
  major: boolean
}

export const MIN_SCALE = 10
export const MAX_SCALE = 400
export const DEFAULT_SCALE = 50
/** Grid spacings (m), finest first. */
export const GRID_LEVELS = [0.5, 1, 5, 10] as const
const COARSEST_STEP = 10

export const DEFAULT_VIEWPORT: Viewport = { scale: DEFAULT_SCALE, offsetX: 96, offsetY: 64 }

export function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale))
}

export function screenToWorld(vp: Viewport, p: Point): Point {
  return { x: (p.x - vp.offsetX) / vp.scale, y: (p.y - vp.offsetY) / vp.scale }
}

export function worldToScreen(vp: Viewport, p: Point): Point {
  return { x: p.x * vp.scale + vp.offsetX, y: p.y * vp.scale + vp.offsetY }
}

/** Zoom by `factor`, keeping the world point under `screenPoint` fixed. Scale is clamped. */
export function zoomAt(vp: Viewport, screenPoint: Point, factor: number): Viewport {
  const scale = clampScale(vp.scale * factor)
  const world = screenToWorld(vp, screenPoint)
  return {
    scale,
    offsetX: screenPoint.x - world.x * scale,
    offsetY: screenPoint.y - world.y * scale,
  }
}

export function panBy(vp: Viewport, dx: number, dy: number): Viewport {
  return { ...vp, offsetX: vp.offsetX + dx, offsetY: vp.offsetY + dy }
}

export function visibleWorldBounds(vp: Viewport, width: number, height: number): Bounds {
  const topLeft = screenToWorld(vp, { x: 0, y: 0 })
  const bottomRight = screenToWorld(vp, { x: width, y: height })
  return { minX: topLeft.x, minY: topLeft.y, maxX: bottomRight.x, maxY: bottomRight.y }
}

/** Zoom as a percentage of the default scale. */
export function zoomPercent(vp: Viewport): number {
  return Math.round((vp.scale / DEFAULT_SCALE) * 100)
}

const FADE_START_PX = 8
const FADE_END_PX = 16

/** Opacity multiplier (0..1) of a grid level: fades out as lines get denser than ~8–16 px apart. */
export function levelOpacity(step: number, scale: number): number {
  const t = (step * scale - FADE_START_PX) / (FADE_END_PX - FADE_START_PX)
  return Math.min(1, Math.max(0, t))
}

export interface GridLevels {
  minorStep: number
  majorStep: number
  /** 0..1, how visible the minor level is (it fades in/out around the comfort threshold). */
  minorOpacity: number
}

/** The finest level that is at least partly visible is "minor"; the next coarser one is "major". */
export function gridLevels(scale: number): GridLevels {
  const steps: readonly number[] = GRID_LEVELS
  const minorStep = steps.find((step) => levelOpacity(step, scale) > 0) ?? COARSEST_STEP
  const majorStep = steps.find((step) => step > minorStep) ?? minorStep
  return { minorStep, majorStep, minorOpacity: levelOpacity(minorStep, scale) }
}

function linesAlong(min: number, max: number, step: number, majorStep: number): GridLine[] {
  const lines: GridLine[] = []
  const first = Math.ceil(min / step)
  const last = Math.floor(max / step)
  for (let i = first; i <= last; i++) {
    const position = i * step + 0 // + 0 turns -0 into 0
    const ratio = position / majorStep
    lines.push({ position, major: Math.abs(ratio - Math.round(ratio)) < 1e-9 })
  }
  return lines
}

export interface GridLines extends GridLevels {
  vertical: GridLine[]
  horizontal: GridLine[]
}

/**
 * Grid lines inside `bounds` only, at the minor level's spacing; lines on the major
 * spacing are flagged `major`. Line count stays bounded at any zoom.
 */
export function gridLines(bounds: Bounds, scale: number): GridLines {
  const levels = gridLevels(scale)
  return {
    ...levels,
    vertical: linesAlong(bounds.minX, bounds.maxX, levels.minorStep, levels.majorStep),
    horizontal: linesAlong(bounds.minY, bounds.maxY, levels.minorStep, levels.majorStep),
  }
}

function boxToWorld(box: Rect, vp: Viewport): Rect {
  return {
    x: (box.x - vp.offsetX) / vp.scale,
    y: (box.y - vp.offsetY) / vp.scale,
    width: box.width / vp.scale,
    height: box.height / vp.scale,
  }
}

/**
 * Snap a screen-space box (e.g. from a Konva transformer) to the world grid while resizing
 * with `anchor`; the edges opposite to the anchor stay where `previous` had them.
 */
export function snapScreenBox(
  previous: Rect,
  next: Rect,
  anchor: string | null,
  vp: Viewport,
  step: number,
  minSize: number,
): Rect {
  const world = snapResizedRect(boxToWorld(previous, vp), boxToWorld(next, vp), anchor, step, minSize)
  return {
    x: world.x * vp.scale + vp.offsetX,
    y: world.y * vp.scale + vp.offsetY,
    width: world.width * vp.scale,
    height: world.height * vp.scale,
  }
}

/** Is the screen point within `radiusPx` pixels of the given world point? */
export function isNearWorldPoint(vp: Viewport, screen: Point, world: Point, radiusPx: number): boolean {
  const target = worldToScreen(vp, world)
  return Math.hypot(screen.x - target.x, screen.y - target.y) <= radiusPx
}
