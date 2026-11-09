export type PacerMode = 'voice' | 'line' | 'lines2'

/** From these voice speeds on, the voice is off and whole lines are highlighted instead of one word. */
export const PACER = { silentFrom: 325, twoLinesFrom: 400 } as const

export function pacerMode(wpm: number): PacerMode {
  if (wpm >= PACER.twoLinesFrom) return 'lines2'
  if (wpm >= PACER.silentFrom) return 'line'
  return 'voice'
}

/** A gap longer than this (locked phone, background tab) resumes from the same word. */
export const MAX_GAP_MS = 2000

/** Where the reading position is after `elapsedMs` at `wpm`; fractional words are kept by the caller. */
export function advance(position: number, elapsedMs: number, wpm: number): number {
  if (elapsedMs > MAX_GAP_MS) return position
  return position + (elapsedMs * wpm) / 60000
}
