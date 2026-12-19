import { polygonArea, polygonPerimeter } from '../geometry'
import { MIN_POINTS, type PolygonShape } from '../model'
import { strings } from '../strings'
import { theme } from '../theme'
import type { Measurement, PointsShapeDefinition } from './types'
import { STROKE_WIDTH, fmt, item, parsePoints, pointsAttr, pointsBounds } from './util'

const { status, units } = strings

const measurePolygon = (s: Omit<PolygonShape, 'id'>): Extract<Measurement, { kind: 'polygon' }> => ({
  kind: 'polygon',
  area: polygonArea(s.points),
  perimeter: polygonPerimeter(s.points),
  vertices: s.points.length,
})

export const polygonDefinition: PointsShapeDefinition<PolygonShape> = {
  closed: true,
  minPoints: MIN_POINTS.polygon,
  withPoints: (_shape, points) => ({ type: 'polygon', points }),
  toolHint: (drawing) => (drawing ? strings.hints.polygonDrawing : strings.hints.polygonStart),
  selectedHint: strings.hints.selectPoints,
  bounds: (s) => pointsBounds(s.points),
  measure: measurePolygon,
  statusItems: (s) => {
    const m = measurePolygon(s)
    return [
      item(status.area, `${fmt(m.area)} ${units.squareMeters}`),
      item(status.perimeter, `${fmt(m.perimeter)} ${units.meters}`),
      item(status.points, String(m.vertices)),
    ]
  },
  toSvg: (s) =>
    `<polygon data-type="polygon" points="${pointsAttr(s.points)}" fill="${theme.print.fill}" stroke="${theme.print.stroke}" stroke-width="${STROKE_WIDTH}" stroke-linejoin="round"/>`,
  parse: (raw) => {
    const points = parsePoints(raw.points, MIN_POINTS.polygon)
    return points ? { type: 'polygon', points } : null
  },
}
