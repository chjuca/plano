import { describe, expect, it } from 'vitest'
import { isActivatableTarget, isPanKey, isTypingTarget, nextTabIndex, resolveKey, type KeyState } from './keys'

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
  ...over,
})

describe('resolveKey', () => {
  it('switches tools with V R P C H (any case)', () => {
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
    expect(resolveKey('Enter', state({ tool: 'polygon', drawing: true }))).toEqual({ type: 'closePolygon' })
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
