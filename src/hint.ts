import { definitions } from './shapes'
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
  if (tool === 'hand') return hints.hand
  if (tool === 'select') {
    return (selectedType && definitions[selectedType].selectedHint) || hints.select
  }
  return definitions[tool].toolHint(drawing)
}
