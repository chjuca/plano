import { describe, expect, it } from 'vitest'
import { saveLabel } from './status'

describe('saveLabel', () => {
  it('labels each state', () => {
    expect(saveLabel('saved').text).toBe('Saved')
    expect(saveLabel('saving').text).toBe('Saving…')
    expect(saveLabel('failed').text).toBe('Not saved')
  })
  it('explains only the failure', () => {
    expect(saveLabel('saved').title).toBeUndefined()
    expect(saveLabel('saving').title).toBeUndefined()
    expect(saveLabel('failed').title).toMatch(/unavailable or full/)
  })
})
