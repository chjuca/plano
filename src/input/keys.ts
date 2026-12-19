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
  | { type: 'finishDraft' }
  | { type: 'undoPoint' }
  | { type: 'deleteSelected' }
  | { type: 'removeVertex' }
  | { type: 'clearVertex' }
  | { type: 'openHelp' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'none' }

export interface KeyState {
  dialogOpen: boolean
  tool: Tool
  /** A polygon or wall has points placed. */
  drawing: boolean
  hasSelection: boolean
  /** A vertex of the selected polygon/wall is active. */
  activeVertex: boolean
}

const NONE: KeyAction = { type: 'none' }
const TOOL_KEYS: Record<string, Tool> = { v: 'select', r: 'rect', p: 'polygon', c: 'circle', w: 'wall', t: 'text', h: 'hand' }

const isPointDrawingTool = (tool: Tool) => tool === 'polygon' || tool === 'wall'

/** Delete removes the active vertex if there is one, else the whole selection. */
function deleteAction(s: KeyState): KeyAction {
  if (s.activeVertex) return { type: 'removeVertex' }
  return s.hasSelection ? { type: 'deleteSelected' } : NONE
}

/** What a (non-pan, non-typing) key press does right now. Pure. */
export function resolveKey(key: string, s: KeyState): KeyAction {
  if (s.dialogOpen) return NONE
  const tool = key.length === 1 ? TOOL_KEYS[key.toLowerCase()] : undefined
  if (tool) return { type: 'setTool', tool }
  switch (key) {
    case '?':
      return { type: 'openHelp' }
    case 'Escape':
      return s.activeVertex ? { type: 'clearVertex' } : { type: 'escape' }
    case 'Enter':
      return isPointDrawingTool(s.tool) && s.drawing ? { type: 'finishDraft' } : NONE
    case 'Backspace':
      if (isPointDrawingTool(s.tool)) return { type: 'undoPoint' } // never deletes a shape while drawing
      return deleteAction(s)
    case 'Delete':
      return isPointDrawingTool(s.tool) ? NONE : deleteAction(s)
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

export interface Modifiers {
  /** Ctrl or Cmd. */
  mod: boolean
  shift: boolean
  alt: boolean
}

/**
 * Ctrl/Cmd shortcuts: Z undo, Shift+Z or Y redo. While a polygon or wall is being drawn, Z removes
 * the last placed point (like Backspace) and redo is disabled, so the document is never touched.
 */
export function resolveModifiedKey(key: string, m: Modifiers, s: KeyState): KeyAction {
  if (s.dialogOpen || !m.mod || m.alt) return NONE
  const k = key.toLowerCase()
  const drawing = isPointDrawingTool(s.tool) && s.drawing
  if (k === 'z' && !m.shift) return drawing ? { type: 'undoPoint' } : { type: 'undo' }
  if ((k === 'z' && m.shift) || (k === 'y' && !m.shift)) return drawing ? NONE : { type: 'redo' }
  return NONE
}
