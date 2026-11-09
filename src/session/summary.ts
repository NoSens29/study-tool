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
  currentVoiceRate: number
  bestVoiceRate: number
  /** 0–100, or null before the first session. */
  memory: number | null
  /** Sorted, unique days with at least one counting session. */
  studyDates: string[]
  /** Counting sessions per day, for the heatmap. */
  sessionsByDate: Record<string, number>
}

export function summarize(stats: Stats, sessions: SessionRecord[], today: string): ProgressSummary {
  const studyDates = [...new Set(sessions.filter((s) => s.countsForStreak).map((s) => s.date))].sort()
  const sessionsByDate: Record<string, number> = {}
  for (const s of sessions) if (s.countsForStreak) sessionsByDate[s.date] = (sessionsByDate[s.date] ?? 0) + 1
  const streak = currentStreak(studyDates, today)
  const chronological = [...sessions].sort((a, b) => a.endedAt.localeCompare(b.endedAt))
  return {
    streak,
    level: levelFor(streak),
    maxStreak: Math.max(stats.maxStreak, longestStreak(studyDates), streak),
    maxCombo: stats.maxCombo,
    currentSpeedWpm: stats.currentSpeedWpm,
    bestWpm: stats.bestWpm,
    currentVoiceRate: stats.currentVoiceRate,
    bestVoiceRate: stats.bestVoiceRate,
    memory: memoryScore(chronological.map((s) => s.memory)),
    studyDates,
    sessionsByDate,
  }
}
