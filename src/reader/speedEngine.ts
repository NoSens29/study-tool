import type { Token } from '../domain/types'
import { sentenceStart } from '../text/tokenize'

export const WPM = { default: 200, step: 25, min: 100, max: 1000 } as const

const REPEAT_PENALTY = 0.9
const SENTENCE_END_FACTOR = 2
/**
 * Longest gap a tick may catch up on. A bigger gap means the page was suspended
 * (locked phone, background tab): resume from the same word instead of skipping text.
 */
const MAX_CATCHUP_MS = 2000

export interface SpeedState {
  index: number
  wpm: number
  playing: boolean
  /** Timestamp (ms) at which the current word was first shown. */
  lastAdvanceAt: number
  finished: boolean
}

const clamp = (wpm: number) => Math.min(WPM.max, Math.max(WPM.min, wpm))

export function initSpeed(wpm: number, startIndex = 0): SpeedState {
  return { index: startIndex, wpm: clamp(wpm), playing: false, lastAdvanceAt: 0, finished: false }
}

export function play(s: SpeedState, now: number): SpeedState {
  if (s.finished) return s
  return { ...s, playing: true, lastAdvanceAt: now }
}

export function pause(s: SpeedState): SpeedState {
  return { ...s, playing: false }
}

/** How long a word stays on screen; sentence ends linger twice as long. */
export function wordDurationMs(_token: Token, wpm: number, isSentenceEnd: boolean): number {
  return (60000 / wpm) * (isSentenceEnd ? SENTENCE_END_FACTOR : 1)
}

const endsSentence = (tokens: Token[], i: number) =>
  i === tokens.length - 1 || tokens[i + 1].sentence !== tokens[i].sentence

/** Advances as many words as the elapsed time covers, so a late tick catches up without drift. */
export function tick(s: SpeedState, tokens: Token[], now: number): SpeedState {
  if (!s.playing || s.finished) return s
  if (tokens.length === 0) return { ...s, playing: false, finished: true }
  if (now - s.lastAdvanceAt > MAX_CATCHUP_MS) return { ...s, lastAdvanceAt: now }
  let { index, lastAdvanceAt } = s
  while (now - lastAdvanceAt >= wordDurationMs(tokens[index], s.wpm, endsSentence(tokens, index))) {
    lastAdvanceAt += wordDurationMs(tokens[index], s.wpm, endsSentence(tokens, index))
    if (index === tokens.length - 1) return { ...s, index, lastAdvanceAt, playing: false, finished: true }
    index++
  }
  return { ...s, index, lastAdvanceAt }
}

export function faster(s: SpeedState): SpeedState {
  return { ...s, wpm: clamp(s.wpm + WPM.step) }
}

export function slower(s: SpeedState): SpeedState {
  return { ...s, wpm: clamp(s.wpm - WPM.step) }
}

/** Pauses, goes back to the start of the current sentence, and eases the speed down 10%. */
export function repeatPhrase(s: SpeedState, tokens: Token[]): SpeedState {
  return {
    ...s,
    index: sentenceStart(tokens, s.index),
    wpm: clamp(Math.round((s.wpm * REPEAT_PENALTY) / 5) * 5),
    playing: false,
    finished: false,
  }
}
