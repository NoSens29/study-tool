import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, DEFAULT_STATS, type SessionRecord } from '../domain/types'
import { exportProgress, ImportError, importProgress, parseSnapshot, snapshotFileName } from './exportImport'
import { createRepo } from './repo'

const freshRepo = (user = 'local') => createRepo(user, 'db-' + crypto.randomUUID())
const NOT_VALID = 'Este archivo no es un respaldo válido de la app.'

const session = (id: string): SessionRecord => ({
  id,
  userId: 'local',
  date: '2026-11-07',
  startedAt: '2026-11-07T10:00:00.000Z',
  endedAt: '2026-11-07T10:20:00.000Z',
  tool: 'speed',
  documentId: 'd1',
  startWpm: 200,
  endWpm: 250,
  blocksCompleted: 1,
  maxCombo: 3,
  reachedEnd: false,
  countsForStreak: true,
  memory: 'regular',
})

async function seeded() {
  const repo = freshRepo()
  await repo.saveStats({ ...DEFAULT_STATS('local'), maxStreak: 7, bestWpm: 300, currentSpeedWpm: 275, maxCombo: 4 })
  await repo.saveSettings({ ...DEFAULT_SETTINGS('local'), boldMode: 'bionic', studyMinutes: 25 })
  await repo.addSession(session('s1'))
  return repo
}

describe('export / import', () => {
  it('round-trips stats, settings and sessions into a fresh repo', async () => {
    const source = await seeded()
    const json = JSON.stringify(await exportProgress(source, new Date(2026, 10, 7)))
    const target = freshRepo()
    await importProgress(target, json)
    expect(await target.getStats()).toEqual(await source.getStats())
    expect(await target.getSettings()).toEqual(await source.getSettings())
    expect(await target.listSessions()).toEqual(await source.listSessions())
  })

  it('exports progress only, never the note texts', async () => {
    const snap = await exportProgress(await seeded(), new Date(2026, 10, 7))
    expect(snap).toMatchObject({ app: 'adhd-study', schemaVersion: 1, userId: 'local' })
    expect(Object.keys(snap)).not.toContain('documents')
  })

  it('names the file with the local date', () => {
    expect(snapshotFileName(new Date(2026, 10, 7, 23, 59))).toBe('progreso-adhd-study-2026-11-07.json')
  })

  it('rejects text that is not JSON', () => {
    expect(() => parseSnapshot('not json')).toThrow(ImportError)
    expect(() => parseSnapshot('not json')).toThrow(NOT_VALID)
  })

  it('rejects JSON from another app', () => {
    expect(() => parseSnapshot('{"app":"other"}')).toThrow(NOT_VALID)
    expect(() => parseSnapshot('null')).toThrow(NOT_VALID)
  })

  it('rejects a newer schema with its own message', () => {
    expect(() => parseSnapshot('{"app":"adhd-study","schemaVersion":2}')).toThrow(
      'Este respaldo es de una versión más nueva de la app.',
    )
  })

  it('rejects a snapshot missing sessions', async () => {
    const snap = await exportProgress(await seeded(), new Date())
    const { sessions: _omit, ...rest } = snap
    expect(() => parseSnapshot(JSON.stringify(rest))).toThrow(NOT_VALID)
  })

  it('rejects a session with an unknown memory answer', async () => {
    const snap = await exportProgress(await seeded(), new Date())
    const bad = { ...snap, sessions: [{ ...snap.sessions[0], memory: 'great' }] }
    expect(() => parseSnapshot(JSON.stringify(bad))).toThrow(NOT_VALID)
  })

  it('leaves existing progress untouched when the import fails', async () => {
    const repo = await seeded()
    await expect(importProgress(repo, 'garbage')).rejects.toBeInstanceOf(ImportError)
    expect(await repo.listSessions()).toHaveLength(1)
    expect((await repo.getStats()).maxStreak).toBe(7)
  })

  it('re-labels imported records with the importing profile', async () => {
    const snap = await exportProgress(await seeded(), new Date())
    const foreign = JSON.stringify({
      ...snap,
      userId: 'other',
      stats: { ...snap.stats, userId: 'other' },
      sessions: snap.sessions.map((s) => ({ ...s, userId: 'other' })),
    })
    const target = freshRepo()
    await importProgress(target, foreign)
    expect((await target.getStats()).userId).toBe('local')
    expect((await target.listSessions())[0].userId).toBe('local')
  })
})

describe('older exports', () => {
  it('import fills the voice speed when the snapshot predates it', async () => {
    const src = freshRepo()
    await src.saveStats({ ...DEFAULT_STATS('local'), maxStreak: 3 })
    const snap = JSON.parse(JSON.stringify(await exportProgress(src, new Date())))
    delete snap.stats.currentVoiceRate
    delete snap.stats.bestVoiceRate
    const dst = freshRepo()
    await importProgress(dst, JSON.stringify(snap))
    expect(await dst.getStats()).toMatchObject({ maxStreak: 3, currentVoiceRate: 1, bestVoiceRate: 0 })
  })
})

describe('theme in backups', () => {
  it('keeps the theme and defaults it for older snapshots', async () => {
    const src = freshRepo()
    await src.saveSettings({ ...DEFAULT_SETTINGS('local'), theme: 'dark' })
    const snap = JSON.parse(JSON.stringify(await exportProgress(src, new Date())))
    const a = freshRepo()
    await importProgress(a, JSON.stringify(snap))
    expect((await a.getSettings()).theme).toBe('dark')
    delete snap.settings.theme
    const b = freshRepo()
    await importProgress(b, JSON.stringify(snap))
    expect((await b.getSettings()).theme).toBe('auto')
  })
})
