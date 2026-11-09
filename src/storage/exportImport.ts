import type { BoldMode, MemoryAnswer, SessionRecord, Settings, Stats, Theme, Tool, UserId } from '../domain/types'
import { localDate } from '../progress/dates'
import type { Repo } from './repo'

export interface ProgressSnapshot {
  app: 'adhd-study'
  schemaVersion: 1
  exportedAt: string
  userId: UserId
  stats: Stats
  settings: Settings
  sessions: SessionRecord[]
}

export class ImportError extends Error {}

const NOT_VALID = 'Este archivo no es un respaldo válido de la app.'
const TOO_NEW = 'Este respaldo es de una versión más nueva de la app.'
const bad = (): never => {
  throw new ImportError(NOT_VALID)
}

const TOOLS: Tool[] = ['speed', 'guided']
const MEMORY: MemoryAnswer[] = ['good', 'regular', 'bad']
const BOLD: BoldMode[] = ['keywords', 'bionic', 'off']
const THEMES: Theme[] = ['auto', 'light', 'dark']

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown) => (typeof v === 'string' ? v : bad())
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : bad())
const bool = (v: unknown) => (typeof v === 'boolean' ? v : bad())
const oneOf = <T extends string>(v: unknown, allowed: T[]): T =>
  allowed.includes(v as T) ? (v as T) : bad()
const numOrNull = (v: unknown) => (v === null ? null : num(v))

function parseStats(v: unknown): Stats {
  if (!isObj(v)) return bad()
  return {
    userId: str(v.userId),
    currentSpeedWpm: num(v.currentSpeedWpm),
    bestWpm: num(v.bestWpm),
    maxStreak: num(v.maxStreak),
    maxCombo: num(v.maxCombo),
    // Exports made before the voice speed existed lack these two.
    currentVoiceRate: v.currentVoiceRate === undefined ? 1 : num(v.currentVoiceRate),
    bestVoiceRate: v.bestVoiceRate === undefined ? 0 : num(v.bestVoiceRate),
  }
}

function parseSettings(v: unknown): Settings {
  if (!isObj(v)) return bad()
  return {
    userId: str(v.userId),
    voiceURI: v.voiceURI === null ? null : str(v.voiceURI),
    voiceRate: num(v.voiceRate),
    boldMode: oneOf(v.boldMode, BOLD),
    studyMinutes: num(v.studyMinutes),
    breakMinutes: num(v.breakMinutes),
    theme: v.theme === undefined ? 'auto' : oneOf(v.theme, THEMES),
  }
}

function parseSession(v: unknown): SessionRecord {
  if (!isObj(v)) return bad()
  const date = str(v.date)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) bad()
  return {
    id: str(v.id),
    userId: str(v.userId),
    date,
    startedAt: str(v.startedAt),
    endedAt: str(v.endedAt),
    tool: oneOf(v.tool, TOOLS),
    documentId: str(v.documentId),
    startWpm: numOrNull(v.startWpm),
    endWpm: numOrNull(v.endWpm),
    blocksCompleted: num(v.blocksCompleted),
    maxCombo: num(v.maxCombo),
    reachedEnd: bool(v.reachedEnd),
    countsForStreak: bool(v.countsForStreak),
    memory: oneOf(v.memory, MEMORY),
  }
}

/** Validates a backup file's text. Throws ImportError (Spanish message) without side effects. */
export function parseSnapshot(json: string): ProgressSnapshot {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return bad()
  }
  if (!isObj(raw) || raw.app !== 'adhd-study' || typeof raw.schemaVersion !== 'number') return bad()
  if (raw.schemaVersion > 1) throw new ImportError(TOO_NEW)
  if (raw.schemaVersion !== 1 || !Array.isArray(raw.sessions)) return bad()
  return {
    app: 'adhd-study',
    schemaVersion: 1,
    exportedAt: str(raw.exportedAt),
    userId: str(raw.userId),
    stats: parseStats(raw.stats),
    settings: parseSettings(raw.settings),
    sessions: raw.sessions.map(parseSession),
  }
}

/** Progress only (stats, settings, sessions). The note texts stay on their device. */
export async function exportProgress(repo: Repo, now: Date): Promise<ProgressSnapshot> {
  const [stats, settings, sessions] = await Promise.all([repo.getStats(), repo.getSettings(), repo.listSessions()])
  return { app: 'adhd-study', schemaVersion: 1, exportedAt: now.toISOString(), userId: stats.userId, stats, settings, sessions }
}

export function snapshotFileName(now: Date): string {
  return `progreso-adhd-study-${localDate(now)}.json`
}

/** Replaces the current progress with the file's. Parses first, so a bad file changes nothing. */
export async function importProgress(repo: Repo, json: string): Promise<void> {
  const snap = parseSnapshot(json)
  const userId = (await repo.getStats()).userId
  await repo.replaceProgress({
    stats: { ...snap.stats, userId },
    settings: { ...snap.settings, userId },
    sessions: snap.sessions.map((s) => ({ ...s, userId })),
  })
}
