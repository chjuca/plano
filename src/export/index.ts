import type { PlanDocument } from '../model'
import { definitionOf, type WorldBounds } from '../shapes'
import { num } from '../shapes/util'
import { parseDocument } from '../storage/document'
import { strings } from '../strings'
import { theme } from '../theme'

const PADDING = 0.5
const PIXELS_PER_METER = 100
export const MAX_PNG_SIDE = 4096
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024

export type { WorldBounds }
export { escapeXml } from '../shapes'

/** Bounding box (meters) of everything in the plan; null when it is empty. */
export function documentBounds(doc: PlanDocument): WorldBounds | null {
  const all = doc.shapes.map((shape) => definitionOf(shape).bounds(shape))
  if (all.length === 0) return null
  return {
    minX: Math.min(...all.map((b) => b.minX)),
    minY: Math.min(...all.map((b) => b.minY)),
    maxX: Math.max(...all.map((b) => b.maxX)),
    maxY: Math.max(...all.map((b) => b.maxY)),
  }
}

export interface SvgSize {
  /** Width and height in meters of the exported picture (content plus padding). */
  width: number
  height: number
}

export function svgSize(doc: PlanDocument): SvgSize {
  const b = documentBounds(doc)
  if (!b) return { width: 1, height: 1 }
  return { width: b.maxX - b.minX + PADDING * 2, height: b.maxY - b.minY + PADDING * 2 }
}

/**
 * Standalone, print-friendly SVG of the plan: white background, dark strokes, light fills,
 * viewBox in meters with 0.5 m padding. Contains no scripts, event attributes or external references.
 */
export function toSvg(doc: PlanDocument): string {
  const b = documentBounds(doc) ?? { minX: 0, minY: 0, maxX: 0, maxY: 0 }
  const { width, height } = svgSize(doc)
  const x = b.minX - PADDING
  const y = b.minY - PADDING
  const body = doc.shapes.map((shape) => definitionOf(shape).toSvg(shape)).join('\n  ')
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${num(x)} ${num(y)} ${num(width)} ${num(height)}" width="${num(width * PIXELS_PER_METER)}" height="${num(height * PIXELS_PER_METER)}">`,
    `  <rect x="${num(x)}" y="${num(y)}" width="${num(width)}" height="${num(height)}" fill="${theme.print.background}"/>`,
    `  ${body}`,
    '</svg>',
  ].join('\n')
}

/** Pixel size of the PNG: 100 px per meter, scaled down so the longest side is at most 4096. */
export function pngDimensions(size: SvgSize): { width: number; height: number } {
  const w = size.width * PIXELS_PER_METER
  const h = size.height * PIXELS_PER_METER
  const k = Math.min(1, MAX_PNG_SIDE / Math.max(w, h))
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }
}

/** Pretty JSON of exactly `{ version, shapes }`. */
export function serializePlan(doc: PlanDocument): string {
  return JSON.stringify({ version: doc.version, shapes: doc.shapes }, null, 2)
}

export type ExportKind = 'png' | 'svg' | 'json'

/** `plano-YYYY-MM-DD.<ext>` using the date's local calendar day. */
export function exportFileName(kind: ExportKind, date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `plano-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.${kind}`
}

export type ImportResult =
  | { ok: true; document: PlanDocument; skipped: number }
  | { ok: false; reason: 'not-json' | 'not-a-plan' | 'empty' | 'too-large' }

/** True when a file is bigger than the import limit. */
export const isTooLarge = (bytes: number): boolean => bytes > MAX_IMPORT_BYTES

/** Interpret the text of a file chosen for import. Reuses the plan validation used for autosave. */
export function interpretImport(text: string): ImportResult {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'not-json' }
  }
  const document = parseDocument(value)
  if (!document) return { ok: false, reason: 'not-a-plan' }
  const total = (value as { shapes: unknown[] }).shapes.length
  if (document.shapes.length === 0) return { ok: false, reason: 'empty' }
  return { ok: true, document, skipped: total - document.shapes.length }
}

export interface ImportMessage {
  kind: 'success' | 'error'
  text: string
}

/** User-facing message for the outcome of an import. Plain text only. */
export function importMessage(result: ImportResult): ImportMessage {
  const { notices } = strings
  if (result.ok) {
    const count = result.document.shapes.length
    return {
      kind: 'success',
      text: result.skipped > 0 ? notices.importedSkipped(count, result.skipped) : notices.imported(count),
    }
  }
  switch (result.reason) {
    case 'not-json':
      return { kind: 'error', text: notices.notJson }
    case 'not-a-plan':
      return { kind: 'error', text: notices.notAPlan }
    case 'empty':
      return { kind: 'error', text: notices.empty }
    case 'too-large':
      return { kind: 'error', text: notices.tooLarge }
  }
}
