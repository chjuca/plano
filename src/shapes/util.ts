import type { Point } from '../model'
import type { StatusItem } from './types'

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
export const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
export const isPositive = (v: unknown): v is number => isNum(v) && v > 0

export function parsePoints(v: unknown, min: number): Point[] | null {
  if (!Array.isArray(v) || v.length < min) return null
  const points: Point[] = []
  for (const p of v) {
    if (!isRecord(p) || !isNum(p.x) || !isNum(p.y)) return null
    points.push({ x: p.x, y: p.y })
  }
  return points
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Compact, noise-free number for SVG attributes. */
export const num = (n: number): string => String(Number(n.toFixed(4)))

export const pointsAttr = (points: readonly Point[]): string => points.map((p) => `${num(p.x)},${num(p.y)}`).join(' ')

/** Two decimals, as the status bar shows lengths and areas. */
export const fmt = (n: number): string => n.toFixed(2)

export const item = (label: string, value: string): StatusItem => ({ label, value })

/** Axis-aligned bounds of a list of points, grown by `margin` on every side. */
export function pointsBounds(points: readonly Point[], margin = 0) {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  return {
    minX: Math.min(...xs) - margin,
    minY: Math.min(...ys) - margin,
    maxX: Math.max(...xs) + margin,
    maxY: Math.max(...ys) + margin,
  }
}

/** Print palette and stroke width shared by every shape's SVG. */
export const STROKE_WIDTH = 0.05
