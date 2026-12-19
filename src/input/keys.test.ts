import { describe, expect, it } from 'vitest'
import { isActivatableTarget, isPanKey, isTypingTarget, nextTabIndex, resolveKey, resolveModifiedKey, type KeyState } from './keys'

const el = (tagName: string, isContentEditable = false) => ({ tagName, isContentEditable })

describe('isTypingTarget', () => {
  it('detects inputs, textareas, selects and contenteditable', () => {
    expect(isTypingTarget(el('INPUT'))).toBe(true)
    expect(isTypingTarget(el('textarea'))).toBe(true)
    expect(isTypingTarget(el('SELECT'))).toBe(true)
    expect(isTypingTarget(el('DIV', true))).toBe(true)
  })
  it('does not treat buttons or the body as typing', () => {
    expect(isTypingTarget(el('BUTTON'))).toBe(false)
    expect(isTypingTarget(el('BODY'))).toBe(false)
  })
})

describe('isActivatableTarget', () => {
  it('detects buttons and links', () => {
    expect(isActivatableTarget(el('BUTTON'))).toBe(true)
    expect(isActivatableTarget(el('a'))).toBe(true)
    expect(isActivatableTarget(el('DIV'))).toBe(false)
  })
})

describe('isPanKey', () => {
  it('is Space on the body or canvas', () => {
    expect(isPanKey('Space', el('BODY'))).toBe(true)
    expect(isPanKey('Space', el('DIV'))).toBe(true)
  })
  it('lets a focused button handle Space natively', () => {
    expect(isPanKey('Space', el('BUTTON'))).toBe(false)
  })
  it('is ignored while typing', () => {
    expect(isPanKey('Space', el('INPUT'))).toBe(false)
  })
  it('ignores other keys', () => {
    expect(isPanKey('KeyV', el('BODY'))).toBe(false)
  })
})

const state = (over: Partial<KeyState> = {}): KeyState => ({
  dialogOpen: false,
  tool: 'select',
  drawing: false,
  hasSelection: false,
  activeVertex: false,
  ...over,
})

describe('resolveKey', () => {
  it('switches tools with V R P C W T H (any case)', () => {
    expect(resolveKey('w', state())).toEqual({ type: 'setTool', tool: 'wall' })
    expect(resolveKey('T', state())).toEqual({ type: 'setTool', tool: 'text' })
    expect(resolveKey('v', state())).toEqual({ type: 'setTool', tool: 'select' })
    expect(resolveKey('R', state())).toEqual({ type: 'setTool', tool: 'rect' })
    expect(resolveKey('p', state())).toEqual({ type: 'setTool', tool: 'polygon' })
    expect(resolveKey('c', state())).toEqual({ type: 'setTool', tool: 'circle' })
    expect(resolveKey('h', state())).toEqual({ type: 'setTool', tool: 'hand' })
  })
  it('does nothing at all while the dialog is open', () => {
    const s = state({ dialogOpen: true, hasSelection: true })
    for (const k of ['r', 'Escape', 'Delete', 'Backspace', 'Enter', '?']) {
      expect(resolveKey(k, s)).toEqual({ type: 'none' })
    }
  })
  it('opens help with ?', () => {
    expect(resolveKey('?', state())).toEqual({ type: 'openHelp' })
  })
  it('Escape always cancels', () => {
    expect(resolveKey('Escape', state())).toEqual({ type: 'escape' })
    expect(resolveKey('Escape', state({ tool: 'polygon', drawing: true }))).toEqual({ type: 'escape' })
  })
  it('Enter closes only a polygon being drawn', () => {
    expect(resolveKey('Enter', state({ tool: 'polygon', drawing: true }))).toEqual({ type: 'finishDraft' })
    expect(resolveKey('Enter', state({ tool: 'polygon', drawing: false }))).toEqual({ type: 'none' })
    expect(resolveKey('Enter', state({ tool: 'select', drawing: true }))).toEqual({ type: 'none' })
  })
  it('Backspace undoes the last point in the polygon tool and never deletes there', () => {
    expect(resolveKey('Backspace', state({ tool: 'polygon', drawing: true, hasSelection: true }))).toEqual({
      type: 'undoPoint',
    })
    expect(resolveKey('Backspace', state({ tool: 'polygon', hasSelection: true }))).toEqual({ type: 'undoPoint' })
  })
  it('Delete/Backspace remove the selection outside the polygon tool', () => {
    expect(resolveKey('Delete', state({ hasSelection: true }))).toEqual({ type: 'deleteSelected' })
    expect(resolveKey('Backspace', state({ hasSelection: true }))).toEqual({ type: 'deleteSelected' })
    expect(resolveKey('Delete', state())).toEqual({ type: 'none' })
    expect(resolveKey('Delete', state({ tool: 'polygon', hasSelection: true }))).toEqual({ type: 'none' })
  })
  it('finishes and undoes a wall draft like a polygon', () => {
    expect(resolveKey('Enter', state({ tool: 'wall', drawing: true }))).toEqual({ type: 'finishDraft' })
    expect(resolveKey('Enter', state({ tool: 'wall' }))).toEqual({ type: 'none' })
    expect(resolveKey('Backspace', state({ tool: 'wall', hasSelection: true }))).toEqual({ type: 'undoPoint' })
    expect(resolveKey('Delete', state({ tool: 'wall', hasSelection: true }))).toEqual({ type: 'none' })
  })
  it('Delete/Backspace remove just the active vertex when there is one', () => {
    const s = state({ hasSelection: true, activeVertex: true })
    expect(resolveKey('Delete', s)).toEqual({ type: 'removeVertex' })
    expect(resolveKey('Backspace', s)).toEqual({ type: 'removeVertex' })
  })
  it('Delete without an active vertex removes the whole shape', () => {
    expect(resolveKey('Delete', state({ hasSelection: true }))).toEqual({ type: 'deleteSelected' })
  })
  it('Escape clears the active vertex first, then the selection', () => {
    expect(resolveKey('Escape', state({ hasSelection: true, activeVertex: true }))).toEqual({ type: 'clearVertex' })
    expect(resolveKey('Escape', state({ hasSelection: true }))).toEqual({ type: 'escape' })
  })
  it('ignores unrelated keys', () => {
    expect(resolveKey('x', state())).toEqual({ type: 'none' })
    expect(resolveKey('Shift', state())).toEqual({ type: 'none' })
  })
})

describe('nextTabIndex', () => {
  it('wraps forwards and backwards', () => {
    expect(nextTabIndex(2, 3, false)).toBe(0)
    expect(nextTabIndex(0, 3, true)).toBe(2)
    expect(nextTabIndex(0, 3, false)).toBe(1)
  })
  it('starts at the ends when focus is outside the trap', () => {
    expect(nextTabIndex(-1, 3, false)).toBe(0)
    expect(nextTabIndex(-1, 3, true)).toBe(2)
  })
  it('handles an empty trap', () => {
    expect(nextTabIndex(-1, 0, false)).toBe(-1)
  })
})

describe('resolveModifiedKey', () => {
  const ctrl = { mod: true, shift: false, alt: false }
  it('Ctrl/Cmd+Z undoes, Ctrl/Cmd+Shift+Z and Ctrl/Cmd+Y redo', () => {
    expect(resolveModifiedKey('z', ctrl, state())).toEqual({ type: 'undo' })
    expect(resolveModifiedKey('Z', { ...ctrl, shift: true }, state())).toEqual({ type: 'redo' })
    expect(resolveModifiedKey('y', ctrl, state())).toEqual({ type: 'redo' })
  })
  it('needs the modifier and ignores Alt and Shift+Y', () => {
    expect(resolveModifiedKey('z', { mod: false, shift: false, alt: false }, state())).toEqual({ type: 'none' })
    expect(resolveModifiedKey('z', { ...ctrl, alt: true }, state())).toEqual({ type: 'none' })
    expect(resolveModifiedKey('y', { ...ctrl, shift: true }, state())).toEqual({ type: 'none' })
    expect(resolveModifiedKey('c', ctrl, state())).toEqual({ type: 'none' })
  })
  it('removes the last point instead of undoing while a polygon or wall is being drawn', () => {
    expect(resolveModifiedKey('z', ctrl, state({ tool: 'polygon', drawing: true }))).toEqual({ type: 'undoPoint' })
    expect(resolveModifiedKey('z', ctrl, state({ tool: 'wall', drawing: true }))).toEqual({ type: 'undoPoint' })
  })
  it('does not redo while drawing', () => {
    expect(resolveModifiedKey('y', ctrl, state({ tool: 'wall', drawing: true }))).toEqual({ type: 'none' })
  })
  it('undoes the document with a point tool active but nothing placed', () => {
    expect(resolveModifiedKey('z', ctrl, state({ tool: 'polygon', drawing: false }))).toEqual({ type: 'undo' })
  })
  it('does nothing while a dialog is open', () => {
    expect(resolveModifiedKey('z', ctrl, state({ dialogOpen: true }))).toEqual({ type: 'none' })
  })
})
