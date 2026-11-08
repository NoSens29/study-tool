import type { SessionRecord, Stats } from '../domain/types'
import { levelFor, type Level } from '../progress/levels'
import { memoryScore } from '../progress/memory'
import { currentStreak, longestStreak } from '../progress/streak'

export interface ProgressSummary {
  streak: number
  level: Level
  maxStreak: number
  maxCombo: number
  currentSpeedWpm: number
  bestWpm: number
  /** 0–100, or null before the first session. */
  memory: number | null
  /** Sorted, unique days with at least one counting session. */
  studyDates: string[]
}

export function summarize(stats: Stats, sessions: SessionRecord[], today: string): ProgressSummary {
  const studyDates = [...new Set(sessions.filter((s) => s.countsForStreak).map((s) => s.date))].sort()
  const streak = currentStreak(studyDates, today)
  const chronological = [...sessions].sort((a, b) => a.endedAt.localeCompare(b.endedAt))
  return {
    streak,
    level: levelFor(streak),
    maxStreak: Math.max(stats.maxStreak, longestStreak(studyDates), streak),
    maxCombo: stats.maxCombo,
    currentSpeedWpm: stats.currentSpeedWpm,
    bestWpm: stats.bestWpm,
    memory: memoryScore(chronological.map((s) => s.memory)),
    studyDates,
  }
}
