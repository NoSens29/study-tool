import { describe, expect, it } from 'vitest'
import { createRepo } from '../storage/repo'
import { finishSession, type FinishInput } from './finishSession'

const freshRepo = () => createRepo('local', 'db-' + crypto.randomUUID())

const input = (over: Partial<FinishInput> = {}): FinishInput => ({
  tool: 'speed',
  documentId: 'd1',
  startedAt: new Date(2026, 10, 7, 10, 0),
  endedAt: new Date(2026, 10, 7, 10, 25),
  startWpm: 200,
  endWpm: 250,
  blocksCompleted: 1,
  maxCombo: 0,
  reachedEnd: false,
  memory: 'good',
  voiceRate: null,
  ...over,
})

describe('finishSession', () => {
  it('saves the session with the local date and streak flag', async () => {
    const repo = freshRepo()
    const rec = await finishSession(repo, input({ endedAt: new Date(2026, 10, 7, 23, 50) }))
    expect(rec).toMatchObject({ date: '2026-11-07', countsForStreak: true, memory: 'good', userId: 'local' })
    expect(await repo.listSessions()).toEqual([rec])
  })

  it('a speed session sets current and best wpm; a slower one lowers current but not best', async () => {
    const repo = freshRepo()
    await finishSession(repo, input({ endWpm: 250 }))
    await finishSession(repo, input({ endWpm: 230 }))
    expect(await repo.getStats()).toMatchObject({ currentSpeedWpm: 230, bestWpm: 250 })
  })

  it('a guided session never touches the wpm stats', async () => {
    const repo = freshRepo()
    await finishSession(repo, input({ tool: 'guided', startWpm: null, endWpm: 999 }))
    expect(await repo.getStats()).toMatchObject({ currentSpeedWpm: 200, bestWpm: 0 })
  })

  it('a session with no completed block and no end of text is saved but does not count for the streak', async () => {
    const repo = freshRepo()
    const rec = await finishSession(repo, input({ blocksCompleted: 0, reachedEnd: false }))
    expect(rec.countsForStreak).toBe(false)
    expect((await repo.getStats()).maxStreak).toBe(0)
  })

  it('reaching the end of the text counts even without a full block', async () => {
    const repo = freshRepo()
    expect((await finishSession(repo, input({ blocksCompleted: 0, reachedEnd: true }))).countsForStreak).toBe(true)
  })

  it('max combo only goes up', async () => {
    const repo = freshRepo()
    await finishSession(repo, input({ maxCombo: 4 }))
    await finishSession(repo, input({ maxCombo: 2 }))
    expect((await repo.getStats()).maxCombo).toBe(4)
  })

  it('max streak grows with consecutive counting days', async () => {
    const repo = freshRepo()
    for (const day of [5, 6, 7]) {
      await finishSession(repo, input({ endedAt: new Date(2026, 10, day, 12, 0) }))
    }
    expect((await repo.getStats()).maxStreak).toBe(3)
  })

  it('a guided session stores its voice speed; the best only goes up', async () => {
    const repo = freshRepo()
    const first = await finishSession(repo, input({ tool: 'guided', startWpm: null, endWpm: null, voiceRate: 1.4 }))
    await finishSession(repo, input({ tool: 'guided', startWpm: null, endWpm: null, voiceRate: 1.1 }))
    expect(first.voiceRate).toBe(1.4)
    expect(await repo.getStats()).toMatchObject({ currentVoiceRate: 1.1, bestVoiceRate: 1.4 })
  })

  it('a speed session leaves the voice speed alone', async () => {
    const repo = freshRepo()
    await finishSession(repo, input())
    expect(await repo.getStats()).toMatchObject({ currentVoiceRate: 1, bestVoiceRate: 0 })
  })
})
