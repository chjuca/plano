import { describe, expect, it } from 'vitest'
import { hintFor } from './hint'

describe('hintFor', () => {
  it('describes each tool', () => {
    expect(hintFor('select', false)).toBe('Click a shape to select it · drag to move · Delete to remove')
    expect(hintFor('rect', false)).toBe('Drag to draw a rectangle')
    expect(hintFor('circle', false)).toBe('Drag from the centre to set the radius')
    expect(hintFor('hand', false)).toBe('Drag to pan')
  })
  it('depends on the polygon drawing state', () => {
    expect(hintFor('polygon', false)).toBe('Click to place the first point')
    expect(hintFor('polygon', true)).toBe(
      'Click to add points · click the first point or press Enter to close · Backspace undoes the last point · Esc cancels',
    )
  })
  it('ignores the drawing flag for other tools', () => {
    expect(hintFor('select', true)).toBe(hintFor('select', false))
  })
})
