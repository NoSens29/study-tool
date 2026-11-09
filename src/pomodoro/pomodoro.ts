export type Phase = 'study' | 'awaitingChoice' | 'break'

export interface PomodoroState {
  phase: Phase
  /** Timestamp (ms) at which the current study block or break began. */
  phaseStartedAt: number
  studyMs: number
  breakMs: number
  blocksCompleted: number
  /** Consecutive study blocks in the current run, counting the one in progress. */
  chain: number
  /** Highest chain ever reached that was 2 or more; 0 if none. */
  maxCombo: number
}

const MINUTE = 60_000

export function startPomodoro(studyMinutes: number, breakMinutes: number, now: number): PomodoroState {
  return {
    phase: 'study',
    phaseStartedAt: now,
    studyMs: studyMinutes * MINUTE,
    breakMs: breakMinutes * MINUTE,
    blocksCompleted: 0,
    chain: 1,
    maxCombo: 0,
  }
}

/**
 * Advances the phase based on wall-clock time, so a locked phone or a
 * background tab still ends up in the right phase. A finished study block
 * waits for the user's choice instead of auto-chaining.
 */
export function pomodoroTick(s: PomodoroState, now: number): PomodoroState {
  if (s.phase === 'study' && now - s.phaseStartedAt >= s.studyMs) {
    return { ...s, phase: 'awaitingChoice', phaseStartedAt: s.phaseStartedAt + s.studyMs, blocksCompleted: s.blocksCompleted + 1 }
  }
  if (s.phase === 'break' && now - s.phaseStartedAt >= s.breakMs) {
    return { ...s, phase: 'study', phaseStartedAt: now }
  }
  return s
}

/** Starts the break; the combo ends (the next study block starts a new chain). */
export function takeBreak(s: PomodoroState, now: number): PomodoroState {
  if (s.phase !== 'awaitingChoice') return s
  return { ...s, phase: 'break', phaseStartedAt: now, chain: 1 }
}

/** Skips the break and starts another study block, extending the combo. No upper limit. */
export function skipBreak(s: PomodoroState, now: number): PomodoroState {
  if (s.phase !== 'awaitingChoice') return s
  const chain = s.chain + 1
  return { ...s, phase: 'study', phaseStartedAt: now, chain, maxCombo: Math.max(s.maxCombo, chain) }
}

/** Gives the current study block its full time again; blocks done and combo stay. */
export function restartBlock(s: PomodoroState, now: number): PomodoroState {
  return s.phase === 'study' ? { ...s, phaseStartedAt: now } : s
}

export function remainingMs(s: PomodoroState, now: number): number {
  if (s.phase === 'awaitingChoice') return 0
  const total = s.phase === 'study' ? s.studyMs : s.breakMs
  return Math.max(0, total - (now - s.phaseStartedAt))
}

export function comboLabel(s: PomodoroState): string | null {
  return s.chain >= 2 ? `COMBO ×${s.chain}` : null
}
