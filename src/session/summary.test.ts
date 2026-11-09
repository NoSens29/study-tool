import { describe, expect, it } from 'vitest'
import { DEFAULT_STATS, type SessionRecord } from '../domain/types'
import { summarize, totals } from './summary'

const s = (date: string, over: Partial<SessionRecord> = {}): SessionRecord => ({
  id: date + Math.random(),
  userId: 'local',
  date,
  startedAt: date + 'T10:00:00.000Z',
  endedAt: date + 'T10:20:00.000Z',
  tool: 'speed',
  documentId: 'd1',
  startWpm: 200,
  endWpm: 250,
  blocksCompleted: 1,
  maxCombo: 0,
  reachedEnd: false,
  countsForStreak: true,
  memory: 'good',
  ...over,
})

describe('summarize', () => {
  it('shows streak 0 after a gap but keeps the max streak record', () => {
    const sessions = ['2026-11-01', '2026-11-02', '2026-11-03'].map((d) => s(d))
    const out = summarize({ ...DEFAULT_STATS('local'), maxStreak: 5 }, sessions, '2026-11-07')
    expect(out.streak).toBe(0)
    expect(out.level.id).toBe('off')
    expect(out.maxStreak).toBe(5)
  })

  it('counts a live streak, levels it up, and lists unique study dates', () => {
    const days = ['2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07']
    const sessions = [...days, '2026-11-07'].map((d) => s(d))
    const out = summarize(DEFAULT_STATS('local'), sessions, '2026-11-07')
    expect(out.streak).toBe(5)
    expect(out.level.id).toBe('copper')
    expect(out.studyDates).toEqual(days)
    expect(out.maxStreak).toBe(5)
  })

  it('ignores sessions that do not count for the streak', () => {
    const out = summarize(DEFAULT_STATS('local'), [s('2026-11-07', { countsForStreak: false })], '2026-11-07')
    expect(out.streak).toBe(0)
    expect(out.studyDates).toEqual([])
  })

  it('computes memory from the answers in chronological order', () => {
    const sessions = [s('2026-11-06', { memory: 'bad' }), s('2026-11-07', { memory: 'good' })]
    expect(summarize(DEFAULT_STATS('local'), sessions, '2026-11-07').memory).toBe(50)
    expect(summarize(DEFAULT_STATS('local'), [], '2026-11-07').memory).toBeNull()
  })

  it('passes the stored records and speed through', () => {
    const stats = { ...DEFAULT_STATS('local'), maxCombo: 6, bestWpm: 400, currentSpeedWpm: 350 }
    expect(summarize(stats, [], '2026-11-07')).toMatchObject({ maxCombo: 6, bestWpm: 400, currentSpeedWpm: 350 })
  })

  it('carries the voice speed and counts sessions per day for the heatmap', () => {
    const sessions = [s('2026-11-05'), s('2026-11-05'), s('2026-11-06', { countsForStreak: false }), s('2026-11-07')]
    const out = summarize({ ...DEFAULT_STATS('local'), currentVoiceRate: 1.3, bestVoiceRate: 1.5 }, sessions, '2026-11-07')
    expect(out).toMatchObject({ currentVoiceRate: 1.3, bestVoiceRate: 1.5 })
    expect(out.sessionsByDate).toEqual({ '2026-11-05': 2, '2026-11-07': 1 })
  })
})

describe('totals', () => {
  it('counts every session and adds up the time between start and end', () => {
    const at = (a: string, b: string, over: Partial<SessionRecord> = {}) =>
      s('2026-11-05', { startedAt: a, endedAt: b, ...over })
    const out = totals([
      at('2026-11-05T10:00:00.000Z', '2026-11-05T10:25:00.000Z'),
      at('2026-11-06T10:00:00.000Z', '2026-11-06T10:05:30.000Z', { countsForStreak: false }),
    ])
    expect(out).toEqual({ sessions: 2, totalMs: 30.5 * 60_000 })
    expect(totals([])).toEqual({ sessions: 0, totalMs: 0 })
  })
})
