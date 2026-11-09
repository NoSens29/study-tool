import { describe, expect, it } from 'vitest'
import { voiceWpm } from './rate'

describe('voiceWpm', () => {
  it('estimates words per minute from the voice speed, rounded to 5', () => {
    expect(voiceWpm(1)).toBe(170)
    expect(voiceWpm(1.5)).toBe(255)
    expect(voiceWpm(0.5)).toBe(85)
    expect(voiceWpm(1.3)).toBe(220)
  })
})
