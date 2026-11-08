export type UserId = string
export type Tool = 'speed' | 'guided'
export type MemoryAnswer = 'good' | 'regular' | 'bad'
export type BoldMode = 'keywords' | 'bionic' | 'off'
export type DocKind = 'pdf' | 'txt' | 'md' | 'paste'

export interface Token {
  text: string
  index: number
  sentence: number
  emphasized: boolean
}

export interface DocumentRecord {
  id: string
  userId: UserId
  name: string
  kind: DocKind
  text: string
  emphasized: string[]
  position: number
  addedAt: string
  lastOpenedAt: string
}

export interface SessionRecord {
  id: string
  userId: UserId
  /** YYYY-MM-DD, device-local calendar day */
  date: string
  startedAt: string
  endedAt: string
  tool: Tool
  documentId: string
  startWpm: number | null
  endWpm: number | null
  blocksCompleted: number
  maxCombo: number
  reachedEnd: boolean
  countsForStreak: boolean
  memory: MemoryAnswer
}

export interface Stats {
  userId: UserId
  currentSpeedWpm: number
  bestWpm: number
  maxStreak: number
  maxCombo: number
}

export interface Settings {
  userId: UserId
  voiceURI: string | null
  voiceRate: number
  boldMode: BoldMode
  studyMinutes: number
  breakMinutes: number
}

export const LOCAL_USER: UserId = 'local'

export const DEFAULT_STATS = (userId: UserId): Stats => ({
  userId,
  currentSpeedWpm: 200,
  bestWpm: 0,
  maxStreak: 0,
  maxCombo: 0,
})

export const DEFAULT_SETTINGS = (userId: UserId): Settings => ({
  userId,
  voiceURI: null,
  voiceRate: 1,
  boldMode: 'keywords',
  studyMinutes: 20,
  breakMinutes: 5,
})
