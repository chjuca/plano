import type { Shape, Tool } from './model'
import { strings } from './strings'

export interface HintContext {
  /** A polygon or wall has points placed. */
  drawing: boolean
  selectedType: Shape['type'] | null
}

/** Contextual hint line: a pure function of the active tool and the drawing/selection state. */
export function hintFor(tool: Tool, { drawing, selectedType }: HintContext): string {
  const { hints } = strings
  switch (tool) {
    case 'select':
      return selectedType === 'polygon' || selectedType === 'wall' ? hints.selectPoints : hints.select
    case 'rect':
      return hints.rect
    case 'polygon':
      return drawing ? hints.polygonDrawing : hints.polygonStart
    case 'circle':
      return hints.circle
    case 'wall':
      return drawing ? hints.wallDrawing : hints.wallStart
    case 'text':
      return hints.text
    case 'hand':
      return hints.hand
  }
}
