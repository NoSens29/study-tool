import { createStore, del, get, getMany, keys, set, setMany, type UseStore } from 'idb-keyval'
import {
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  LOCAL_USER,
  type DocumentRecord,
  type SessionRecord,
  type Settings,
  type Stats,
  type UserId,
} from '../domain/types'

export interface Repo {
  getStats(): Promise<Stats>
  saveStats(s: Stats): Promise<void>
  getSettings(): Promise<Settings>
  saveSettings(s: Settings): Promise<void>
  listSessions(): Promise<SessionRecord[]>
  addSession(s: SessionRecord): Promise<void>
  /** Sorted by lastOpenedAt, most recent first. */
  listDocuments(): Promise<DocumentRecord[]>
  getDocument(id: string): Promise<DocumentRecord | undefined>
  saveDocument(d: DocumentRecord): Promise<void>
  deleteDocument(id: string): Promise<void>
  /** Swaps stats, settings and sessions in one transaction. Documents are untouched. */
  replaceProgress(p: { stats: Stats; settings: Settings; sessions: SessionRecord[] }): Promise<void>
}

export function createRepo(userId: UserId = LOCAL_USER, dbName = 'adhd-study'): Repo {
  const store: UseStore = createStore(dbName, 'kv')
  const k = {
    stats: `${userId}:stats`,
    settings: `${userId}:settings`,
    sessions: `${userId}:sessions`,
    docPrefix: `${userId}:doc:`,
  }

  return {
    async getStats() {
      return { ...DEFAULT_STATS(userId), ...(await get<Partial<Stats>>(k.stats, store)) }
    },
    saveStats: (s) => set(k.stats, s, store),
    async getSettings() {
      return { ...DEFAULT_SETTINGS(userId), ...(await get<Partial<Settings>>(k.settings, store)) }
    },
    saveSettings: (s) => set(k.settings, s, store),
    async listSessions() {
      return (await get<SessionRecord[]>(k.sessions, store)) ?? []
    },
    async addSession(s) {
      const all = (await get<SessionRecord[]>(k.sessions, store)) ?? []
      await set(k.sessions, [...all, s], store)
    },
    async listDocuments() {
      const all = await keys<string>(store)
      const ids = all.filter((key) => key.startsWith(k.docPrefix))
      const docs = (await getMany<DocumentRecord>(ids, store)).filter(
        (d): d is DocumentRecord => d !== undefined,
      )
      return docs.sort((a, b) => b.lastOpenedAt.localeCompare(a.lastOpenedAt))
    },
    getDocument: (id) => get<DocumentRecord>(k.docPrefix + id, store),
    saveDocument: (d) => set(k.docPrefix + d.id, d, store),
    deleteDocument: (id) => del(k.docPrefix + id, store),
    replaceProgress: (p) =>
      setMany(
        [
          [k.stats, p.stats],
          [k.settings, p.settings],
          [k.sessions, p.sessions],
        ],
        store,
      ),
  }
}
