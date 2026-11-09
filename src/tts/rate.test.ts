import { describe, expect, it } from 'vitest'
import { clampVoiceWpm, VOICE_WPM, voiceWpm, wpmToRate } from './rate'

describe('voice speed in words per minute', () => {
  it('converts between the speech rate and an estimated wpm', () => {
    expect(voiceWpm(1)).toBe(170)
    expect(voiceWpm(1.5)).toBe(255)
    expect(wpmToRate(170)).toBe(1)
    expect(voiceWpm(wpmToRate(183))).toBe(183)
  })

  it('keeps the wpm inside what the voice can do', () => {
    expect(VOICE_WPM).toEqual({ min: 85, max: 1700, step: 25 })
    expect(clampVoiceWpm(10)).toBe(85)
    expect(clampVoiceWpm(900)).toBe(900)
    expect(clampVoiceWpm(5000)).toBe(1700)
    expect(clampVoiceWpm(200.4)).toBe(200)
  })
})
