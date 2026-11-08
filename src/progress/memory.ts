import type { MemoryAnswer } from '../domain/types'

const POINTS: Record<MemoryAnswer, number> = { good: 100, regular: 50, bad: 0 }
const WINDOW = 10

/** Average of the last 10 answers (oldest → newest), rounded; null with no answers. */
export function memoryScore(answers: MemoryAnswer[]): number | null {
  const recent = answers.slice(-WINDOW)
  if (recent.length === 0) return null
  return Math.round(recent.reduce((sum, a) => sum + POINTS[a], 0) / recent.length)
}
