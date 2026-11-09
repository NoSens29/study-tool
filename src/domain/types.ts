export type UserId = string
export type Tool = 'speed' | 'guided'
export type MemoryAnswer = 'good' | 'regular' | 'bad'
export type BoldMode = 'keywords' | 'bionic' | 'off'
export type Theme = 'auto' | 'light' | 'dark'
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
  /** Voice speed used in a guided session; absent in older saves. */
  voiceRate?: number | null
}

export interface Stats {
  userId: UserId
  currentSpeedWpm: number
  bestWpm: number
  /** Guided reader voice speed (1 = normal). */
  currentVoiceRate: number
  bestVoiceRate: number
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
  theme: Theme
}

export const LOCAL_USER: UserId = 'local'

export const DEFAULT_STATS = (userId: UserId): Stats => ({
  userId,
  currentSpeedWpm: 200,
  bestWpm: 0,
  currentVoiceRate: 1,
  bestVoiceRate: 0,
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
  theme: 'auto',
})
