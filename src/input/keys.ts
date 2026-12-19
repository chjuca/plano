import type { Tool } from '../model'

/** Minimal description of a key event's target, so the decisions below stay pure. */
export interface KeyTarget {
  tagName: string
  isContentEditable: boolean
}

const TYPING_TAGS = ['INPUT', 'TEXTAREA', 'SELECT']
const ACTIVATABLE_TAGS = ['BUTTON', 'A', 'SUMMARY']

/** True when the user is typing in a field: editor shortcuts must be ignored. */
export function isTypingTarget(t: KeyTarget): boolean {
  return t.isContentEditable || TYPING_TAGS.includes(t.tagName.toUpperCase())
}

/** True when the focused element handles Space itself (buttons, links). */
export function isActivatableTarget(t: KeyTarget): boolean {
  return ACTIVATABLE_TAGS.includes(t.tagName.toUpperCase())
}

/** Space starts pan mode unless the user is typing or a focused button should be activated. */
export function isPanKey(code: string, t: KeyTarget): boolean {
  return code === 'Space' && !isTypingTarget(t) && !isActivatableTarget(t)
}

export type KeyAction =
  | { type: 'setTool'; tool: Tool }
  | { type: 'escape' }
  | { type: 'closePolygon' }
  | { type: 'undoPoint' }
  | { type: 'deleteSelected' }
  | { type: 'openHelp' }
  | { type: 'none' }

export interface KeyState {
  dialogOpen: boolean
  tool: Tool
  /** A polygon has points placed. */
  drawing: boolean
  hasSelection: boolean
}

const NONE: KeyAction = { type: 'none' }
const TOOL_KEYS: Record<string, Tool> = { v: 'select', r: 'rect', p: 'polygon', c: 'circle', h: 'hand' }

/** What a (non-pan, non-typing) key press does right now. Pure. */
export function resolveKey(key: string, s: KeyState): KeyAction {
  if (s.dialogOpen) return NONE
  const tool = key.length === 1 ? TOOL_KEYS[key.toLowerCase()] : undefined
  if (tool) return { type: 'setTool', tool }
  switch (key) {
    case '?':
      return { type: 'openHelp' }
    case 'Escape':
      return { type: 'escape' }
    case 'Enter':
      return s.tool === 'polygon' && s.drawing ? { type: 'closePolygon' } : NONE
    case 'Backspace':
      if (s.tool === 'polygon') return { type: 'undoPoint' } // never deletes a shape while drawing
      return s.hasSelection ? { type: 'deleteSelected' } : NONE
    case 'Delete':
      return s.tool !== 'polygon' && s.hasSelection ? { type: 'deleteSelected' } : NONE
    default:
      return NONE
  }
}

/** Next focus index when Tab is pressed inside a focus trap of `count` elements. */
export function nextTabIndex(current: number, count: number, backwards: boolean): number {
  if (count <= 0) return -1
  if (current < 0) return backwards ? count - 1 : 0
  return (current + (backwards ? -1 : 1) + count) % count
}
