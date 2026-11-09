/** Rough words per minute of a Spanish system voice at normal speed (1×); real voices vary. */
export const BASE_VOICE_WPM = 170

export function voiceWpm(rate: number): number {
  return Math.round((rate * BASE_VOICE_WPM) / 5) * 5
}
