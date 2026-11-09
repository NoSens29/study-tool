import { describe, expect, it } from 'vitest'
import { DEFAULT_STATS, type DocumentRecord, type SessionRecord } from '../domain/types'
import { createRepo } from './repo'

const freshDb = () => 'db-' + crypto.randomUUID()

const doc = (id: string, lastOpenedAt: string): DocumentRecord => ({
  id,
  userId: 'local',
  name: id,
  kind: 'txt',
  text: 'hola',
  emphasized: [],
  position: 0,
  addedAt: lastOpenedAt,
  lastOpenedAt,
})

const session = (id: string, userId = 'local'): SessionRecord => ({
  id,
  userId,
  date: '2026-11-07',
  startedAt: '2026-11-07T10:00:00.000Z',
  endedAt: '2026-11-07T10:20:00.000Z',
  tool: 'speed',
  documentId: 'd1',
  startWpm: 200,
  endWpm: 250,
  blocksCompleted: 1,
  maxCombo: 0,
  reachedEnd: false,
  countsForStreak: true,
  memory: 'good',
})

describe('repo', () => {
  it('returns defaults on a fresh db', async () => {
    const r = createRepo('local', freshDb())
    expect(await r.getStats()).toEqual(DEFAULT_STATS('local'))
    expect((await r.getSettings()).studyMinutes).toBe(20)
    expect(await r.listSessions()).toEqual([])
  })

  it('lists documents most recently opened first', async () => {
    const r = createRepo('local', freshDb())
    await r.saveDocument(doc('old', '2026-01-01T00:00:00.000Z'))
    await r.saveDocument(doc('new', '2026-02-01T00:00:00.000Z'))
    expect((await r.listDocuments()).map((d) => d.id)).toEqual(['new', 'old'])
  })

  it('replaceProgress swaps stats/settings/sessions but keeps documents', async () => {
    const r = createRepo('local', freshDb())
    await r.saveDocument(doc('d1', '2026-01-01T00:00:00.000Z'))
    await r.addSession(session('s1'))
    const stats = { ...DEFAULT_STATS('local'), maxStreak: 9 }
    await r.replaceProgress({ stats, settings: await r.getSettings(), sessions: [] })
    expect(await r.listSessions()).toEqual([])
    expect((await r.getStats()).maxStreak).toBe(9)
    expect(await r.getDocument('d1')).toBeDefined()
  })

  it('isolates users by userId', async () => {
    const db = freshDb()
    await createRepo('a', db).addSession(session('s1', 'a'))
    expect(await createRepo('b', db).listSessions()).toEqual([])
  })

  it('deletes a document', async () => {
    const r = createRepo('local', freshDb())
    await r.saveDocument(doc('d1', '2026-01-01T00:00:00.000Z'))
    await r.deleteDocument('d1')
    expect(await r.getDocument('d1')).toBeUndefined()
  })
})

describe('stats saved before voice speed existed', () => {
  it('fills the new fields with defaults', async () => {
    const { set, createStore } = await import('idb-keyval')
    const name = 'old-' + crypto.randomUUID()
    await set('local:stats', { userId: 'local', currentSpeedWpm: 300, bestWpm: 320, maxStreak: 4, maxCombo: 2 }, createStore(name, 'kv'))
    expect(await createRepo('local', name).getStats()).toMatchObject({ currentSpeedWpm: 300, currentVoiceRate: 1, bestVoiceRate: 0 })
  })
})
