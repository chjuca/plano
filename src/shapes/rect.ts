import { rectArea } from '../geometry'
import type { RectShape } from '../model'
import { strings } from '../strings'
import { theme } from '../theme'
import type { Measurement, ShapeDefinition } from './types'
import { STROKE_WIDTH, fmt, isNum, isPositive, item, num } from './util'

const { status, units } = strings

const measureRect = (s: Omit<RectShape, 'id'>): Extract<Measurement, { kind: 'rect' }> => ({
  kind: 'rect',
  width: s.width,
  height: s.height,
  area: rectArea(s),
})

export const rectDefinition: ShapeDefinition<RectShape> = {
  toolHint: () => strings.hints.rect,
  bounds: (s) => ({ minX: s.x, minY: s.y, maxX: s.x + s.width, maxY: s.y + s.height }),
  measure: measureRect,
  statusItems: (s) => {
    const m = measureRect(s)
    return [
      item(status.size, `${fmt(m.width)} × ${fmt(m.height)} ${units.meters}`),
      item(status.area, `${fmt(m.area)} ${units.squareMeters}`),
    ]
  },
  toSvg: (s) =>
    `<rect data-type="rect" x="${num(s.x)}" y="${num(s.y)}" width="${num(s.width)}" height="${num(s.height)}" fill="${theme.print.fill}" stroke="${theme.print.stroke}" stroke-width="${STROKE_WIDTH}"/>`,
  parse: (raw) =>
    isNum(raw.x) && isNum(raw.y) && isPositive(raw.width) && isPositive(raw.height)
      ? { type: 'rect', x: raw.x, y: raw.y, width: raw.width, height: raw.height }
      : null,
}
