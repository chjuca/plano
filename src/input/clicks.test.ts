import { describe, expect, it } from 'vitest'
import { isDoubleClick } from './clicks'

const click = (time: number, x: number, y: number) => ({ time, x, y })

describe('isDoubleClick', () => {
  it('is true for a fast second click on the same spot', () => {
    expect(isDoubleClick(click(1000, 200, 150), click(1100, 200, 150))).toBe(true)
    expect(isDoubleClick(click(1000, 200, 150), click(1250, 203, 152))).toBe(true)
  })
  it('is false for fast clicks on different spots', () => {
    expect(isDoubleClick(click(1000, 200, 150), click(1100, 400, 150))).toBe(false)
    expect(isDoubleClick(click(1000, 200, 150), click(1100, 200, 160))).toBe(false)
  })
  it('is false for a slow second click on the same spot', () => {
    expect(isDoubleClick(click(1000, 200, 150), click(1600, 200, 150))).toBe(false)
  })
  it('is false without a previous click', () => {
    expect(isDoubleClick(null, click(1000, 0, 0))).toBe(false)
  })
})
