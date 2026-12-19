import { circleArea, circleCircumference } from '../geometry'
import type { CircleShape } from '../model'
import { strings } from '../strings'
import { theme } from '../theme'
import type { Measurement, ShapeDefinition } from './types'
import { STROKE_WIDTH, fmt, isNum, isPositive, item, num } from './util'

const { status, units } = strings

const measureCircle = (s: Omit<CircleShape, 'id'>): Extract<Measurement, { kind: 'circle' }> => ({
  kind: 'circle',
  radius: s.radius,
  diameter: s.radius * 2,
  area: circleArea(s.radius),
  circumference: circleCircumference(s.radius),
})

export const circleDefinition: ShapeDefinition<CircleShape> = {
  toolHint: () => strings.hints.circle,
  bounds: (s) => ({ minX: s.cx - s.radius, minY: s.cy - s.radius, maxX: s.cx + s.radius, maxY: s.cy + s.radius }),
  measure: measureCircle,
  statusItems: (s) => {
    const m = measureCircle(s)
    return [
      item(status.radius, `${fmt(m.radius)} ${units.meters}`),
      item(status.diameter, `${fmt(m.diameter)} ${units.meters}`),
      item(status.area, `${fmt(m.area)} ${units.squareMeters}`),
      item(status.circumference, `${fmt(m.circumference)} ${units.meters}`),
    ]
  },
  toSvg: (s) =>
    `<circle data-type="circle" cx="${num(s.cx)}" cy="${num(s.cy)}" r="${num(s.radius)}" fill="${theme.print.fill}" stroke="${theme.print.stroke}" stroke-width="${STROKE_WIDTH}"/>`,
  parse: (raw) =>
    isNum(raw.cx) && isNum(raw.cy) && isPositive(raw.radius)
      ? { type: 'circle', cx: raw.cx, cy: raw.cy, radius: raw.radius }
      : null,
}
