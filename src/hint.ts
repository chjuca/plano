import type { Tool } from './model'
import { strings } from './strings'

/** Contextual hint line: a pure function of the active tool and the drawing state. */
export function hintFor(tool: Tool, drawingPolygon: boolean): string {
  const { hints } = strings
  switch (tool) {
    case 'select':
      return hints.select
    case 'rect':
      return hints.rect
    case 'polygon':
      return drawingPolygon ? hints.polygonDrawing : hints.polygonStart
    case 'circle':
      return hints.circle
    case 'hand':
      return hints.hand
  }
}
