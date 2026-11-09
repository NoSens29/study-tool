import type { MemoryAnswer, SessionRecord, Tool } from '../domain/types'
import { localDate } from '../progress/dates'
import { longestStreak } from '../progress/streak'
import type { Repo } from '../storage/repo'

export interface FinishInput {
  tool: Tool
  documentId: string
  startedAt: Date
  endedAt: Date
  startWpm: number | null
  endWpm: number | null
  blocksCompleted: number
  maxCombo: number
  reachedEnd: boolean
  memory: MemoryAnswer
  voiceRate?: number | null
}

/**
 * Saves a finished session and folds it into the stats. Only Speed reader
 * sessions move the wpm numbers and only guided ones the voice speed; every session can move the combo record,
 * and a session counts for the streak once a block was completed or the
 * text was read to the end.
 */
export async function finishSession(repo: Repo, input: FinishInput): Promise<SessionRecord> {
  const [stats, sessions] = await Promise.all([repo.getStats(), repo.listSessions()])
  const record: SessionRecord = {
    id: crypto.randomUUID(),
    userId: stats.userId,
    date: localDate(input.endedAt),
    startedAt: input.startedAt.toISOString(),
    endedAt: input.endedAt.toISOString(),
    tool: input.tool,
    documentId: input.documentId,
    startWpm: input.startWpm,
    endWpm: input.endWpm,
    blocksCompleted: input.blocksCompleted,
    maxCombo: input.maxCombo,
    reachedEnd: input.reachedEnd,
    countsForStreak: input.blocksCompleted >= 1 || input.reachedEnd,
    memory: input.memory,
    voiceRate: input.voiceRate ?? null,
  }

  const studyDates = [...sessions, record].filter((s) => s.countsForStreak).map((s) => s.date)
  const next = {
    ...stats,
    maxCombo: Math.max(stats.maxCombo, input.maxCombo),
    maxStreak: Math.max(stats.maxStreak, longestStreak(studyDates)),
  }
  if (input.tool === 'speed' && input.endWpm !== null) {
    next.currentSpeedWpm = input.endWpm
    next.bestWpm = Math.max(stats.bestWpm, input.endWpm)
  }

  if (input.tool === 'guided' && input.voiceRate != null) {
    next.currentVoiceRate = input.voiceRate
    next.bestVoiceRate = Math.max(stats.bestVoiceRate, input.voiceRate)
  }

  await repo.addSession(record)
  await repo.saveStats(next)
  return record
}
