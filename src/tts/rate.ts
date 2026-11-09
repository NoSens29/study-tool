/** Rough words per minute of a Spanish system voice at normal speed (1×); real voices vary. */
export const BASE_VOICE_WPM = 170

/** What the user can pick (0.5×–2× of the base). */
export const VOICE_WPM = { min: 85, max: 340, step: 25 } as const

export const voiceWpm = (rate: number): number => Math.round(rate * BASE_VOICE_WPM)
export const wpmToRate = (wpm: number): number => wpm / BASE_VOICE_WPM
export const clampVoiceWpm = (wpm: number): number =>
  Math.min(VOICE_WPM.max, Math.max(VOICE_WPM.min, Math.round(wpm)))
