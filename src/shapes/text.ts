import { MAX_TEXT_LENGTH, type TextShape } from '../model'
import { strings } from '../strings'
import { theme } from '../theme'
import type { Measurement, ShapeDefinition } from './types'
import { escapeXml, isNum, isPositive, item, num } from './util'

/** Estimated width of a label as a fraction of its letter height, per character. */
const TEXT_WIDTH_PER_CHAR = 0.6

const measureText = (s: Omit<TextShape, 'id'>): Extract<Measurement, { kind: 'text' }> => ({
  kind: 'text',
  text: s.text,
})

export const textDefinition: ShapeDefinition<TextShape> = {
  toolHint: () => strings.hints.text,
  bounds: (s) => ({
    minX: s.x,
    minY: s.y,
    maxX: s.x + s.text.length * s.size * TEXT_WIDTH_PER_CHAR,
    maxY: s.y + s.size,
  }),
  measure: measureText,
  statusItems: (s) => [item(strings.status.text, measureText(s).text)],
  toSvg: (s) =>
    `<text data-type="text" x="${num(s.x)}" y="${num(s.y)}" font-size="${num(s.size)}" font-family="system-ui, sans-serif" dominant-baseline="hanging" fill="${theme.print.text}">${escapeXml(s.text)}</text>`,
  parse: (raw) =>
    isNum(raw.x) &&
    isNum(raw.y) &&
    typeof raw.text === 'string' &&
    raw.text.trim() !== '' &&
    raw.text.length <= MAX_TEXT_LENGTH &&
    isPositive(raw.size)
      ? { type: 'text', x: raw.x, y: raw.y, text: raw.text, size: raw.size }
      : null,
}
