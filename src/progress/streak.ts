import { addDays } from './dates'

/**
 * Consecutive study days ending today, or ending yesterday if today has no
 * session yet (the streak is still alive until the day is over). 0 otherwise.
 */
export function currentStreak(studyDates: string[], today: string): number {
  const days = new Set(studyDates)
  let cursor = days.has(today) ? today : addDays(today, -1)
  let n = 0
  while (days.has(cursor)) {
    n++
    cursor = addDays(cursor, -1)
  }
  return n
}

export function longestStreak(studyDates: string[]): number {
  const sorted = [...new Set(studyDates)].sort()
  let best = 0
  let run = 0
  let prev: string | null = null
  for (const d of sorted) {
    run = prev !== null && addDays(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}
