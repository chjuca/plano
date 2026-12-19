import { polylineLength } from '../geometry'
import { MIN_POINTS, type WallShape } from '../model'
import { strings } from '../strings'
import { theme } from '../theme'
import type { Measurement, PointsShapeDefinition } from './types'
import { fmt, isPositive, item, num, parsePoints, pointsAttr, pointsBounds } from './util'

const { status, units } = strings

const measureWall = (s: Omit<WallShape, 'id'>): Extract<Measurement, { kind: 'wall' }> => ({
  kind: 'wall',
  length: polylineLength(s.points),
  segments: Math.max(0, s.points.length - 1),
})

export const wallDefinition: PointsShapeDefinition<WallShape> = {
  closed: false,
  minPoints: MIN_POINTS.wall,
  withPoints: (shape, points) => ({ type: 'wall', points, thickness: shape.thickness }),
  toolHint: (drawing) => (drawing ? strings.hints.wallDrawing : strings.hints.wallStart),
  selectedHint: strings.hints.selectPoints,
  bounds: (s) => pointsBounds(s.points, s.thickness / 2),
  measure: measureWall,
  statusItems: (s) => {
    const m = measureWall(s)
    return [item(status.length, `${fmt(m.length)} ${units.meters}`), item(status.segments, String(m.segments))]
  },
  toSvg: (s) =>
    `<polyline data-type="wall" points="${pointsAttr(s.points)}" fill="none" stroke="${theme.print.stroke}" stroke-width="${num(s.thickness)}" stroke-linejoin="miter" stroke-linecap="butt"/>`,
  parse: (raw) => {
    const points = parsePoints(raw.points, MIN_POINTS.wall)
    return points && isPositive(raw.thickness) ? { type: 'wall', points, thickness: raw.thickness } : null
  },
}
