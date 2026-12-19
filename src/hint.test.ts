import { describe, expect, it } from 'vitest'
import { hintFor, type HintContext } from './hint'

const ctx = (over: Partial<HintContext> = {}): HintContext => ({ drawing: false, selectedType: null, ...over })

describe('hintFor', () => {
  it('describes each tool', () => {
    expect(hintFor('select', ctx())).toBe('Click a shape to select it · drag to move · Delete to remove')
    expect(hintFor('rect', ctx())).toBe('Drag to draw a rectangle')
    expect(hintFor('circle', ctx())).toBe('Drag from the centre to set the radius')
    expect(hintFor('text', ctx())).toBe('Click where the label goes, type, then press Enter')
    expect(hintFor('hand', ctx())).toBe('Drag to pan')
  })
  it('depends on the polygon drawing state', () => {
    expect(hintFor('polygon', ctx())).toBe('Click to place the first point')
    expect(hintFor('polygon', ctx({ drawing: true }))).toBe(
      'Click to add points · click the first point or press Enter to close · Backspace undoes the last point · Esc cancels',
    )
  })
  it('depends on the wall drawing state', () => {
    expect(hintFor('wall', ctx())).toBe('Click to place the first point')
    expect(hintFor('wall', ctx({ drawing: true }))).toBe(
      'Click to add points · press Enter or double-click to finish · Backspace undoes the last point · Esc cancels',
    )
  })
  it('explains point editing when a polygon or wall is selected', () => {
    const text = 'Drag a point to reshape · click + to add a point · select a point and press Delete to remove it'
    expect(hintFor('select', ctx({ selectedType: 'polygon' }))).toBe(text)
    expect(hintFor('select', ctx({ selectedType: 'wall' }))).toBe(text)
    expect(hintFor('select', ctx({ selectedType: 'rect' }))).toBe(hintFor('select', ctx()))
  })
  it('ignores the drawing flag for other tools', () => {
    expect(hintFor('select', ctx({ drawing: true }))).toBe(hintFor('select', ctx()))
  })
})
