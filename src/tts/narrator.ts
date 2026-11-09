import type { Token } from '../domain/types'
import { BASE_VOICE_WPM } from './rate'

export interface Narrator {
  /** Speaks from this token to the end of the text, one sentence at a time. */
  play(fromIndex: number): void
  pause(): void
  stop(): void
  jumpTo(index: number): void
  setRate(rate: number): void
  setVoice(v: SpeechSynthesisVoice): void
}

export interface NarratorOptions {
  synth: SpeechSynthesis
  tokens: Token[]
  voice: SpeechSynthesisVoice
  rate: number
  onWord(index: number): void
  onEnd(): void
  /** Speech failed for real (not because we cancelled it): the screen should stop showing "playing". */
  onStop?(): void
  now?: () => number
  setTimer?: (fn: () => void, ms: number) => unknown
  clearTimer?: (id: unknown) => void
}

/** If the browser never says speech started, start the highlight clock anyway after this long. */
const START_FALLBACK_MS = 800
/** Shorter sentences are too noisy to judge the voice's real speed from. */
const MIN_WORDS_TO_CALIBRATE = 3
const MIN_CORRECTION = 0.25
const MAX_CORRECTION = 4
const MIN_RATE = 0.1
const MAX_RATE = 10

interface Group {
  first: number
  last: number
}

function sentenceGroups(tokens: Token[]): Group[] {
  const groups: Group[] = []
  tokens.forEach((t, i) => {
    const g = groups[groups.length - 1]
    if (g && tokens[g.last].sentence === t.sentence) g.last = i
    else groups.push({ first: i, last: i })
  })
  return groups
}

export function createNarrator(o: NarratorOptions): Narrator {
  const { synth, tokens } = o
  const now = o.now ?? (() => Date.now())
  const setTimer = o.setTimer ?? ((fn, ms) => setTimeout(fn, ms))
  const clearTimer = o.clearTimer ?? ((id) => clearTimeout(id as ReturnType<typeof setTimeout>))
  const groups = sentenceGroups(tokens)

  let voice = o.voice
  let rate = o.rate
  let playing = false
  let lastWord = -1
  /**
   * How much faster or slower than asked the voice has to be spoken to really run at the chosen wpm.
   * Learned sentence by sentence: the highlight follows the wpm clock, and the voice is tuned to match it.
   */
  let correction = 1
  /** Bumped on every pause/stop/jump so late events from cancelled speech are ignored. */
  let generation = 0
  let timers: unknown[] = []

  const clearTimers = () => {
    timers.forEach(clearTimer)
    timers = []
  }
  const emit = (index: number) => {
    if (index === lastWord) return
    lastWord = index
    o.onWord(index)
  }

  function speakFrom(startIndex: number) {
    const group = groups.find((g) => startIndex >= g.first && startIndex <= g.last)
    if (!group) {
      playing = false
      o.onEnd()
      return
    }
    const mine = generation
    const slice = tokens.slice(startIndex, group.last + 1)
    const charStarts: number[] = []
    let offset = 0
    for (const t of slice) {
      charStarts.push(offset)
      offset += t.text.length + 1
    }

    const u = new SpeechSynthesisUtterance(slice.map((t) => t.text).join(' '))
    u.voice = voice
    u.lang = voice.lang
    u.rate = Math.min(MAX_RATE, Math.max(MIN_RATE, rate * correction))

    // The highlight is a plain clock: one word every 60000 / wpm ms, started when speech starts.
    // It does not listen to the voice's word events (late and bunched up on many devices).
    const msPerWord = 60000 / (BASE_VOICE_WPM * rate)
    let shown = startIndex
    let startedAt: number | null = null

    const show = (index: number) => {
      if (index <= shown || mine !== generation) return
      shown = index
      emit(index)
    }
    const startClock = () => {
      if (startedAt !== null || mine !== generation) return
      startedAt = now()
      for (let k = 1; k < slice.length; k++) {
        timers.push(setTimer(() => show(startIndex + k), k * msPerWord))
      }
    }

    u.onstart = () => {
      if (mine !== generation) return
      startClock()
    }
    u.onend = () => {
      if (mine !== generation) return
      clearTimers()
      if (startedAt !== null && slice.length >= MIN_WORDS_TO_CALIBRATE) {
        // Slower than the chosen wpm → speak the next sentence faster, and the other way round.
        const ratio = (now() - startedAt) / (slice.length * msPerWord)
        correction = Math.min(MAX_CORRECTION, Math.max(MIN_CORRECTION, correction * Math.sqrt(ratio)))
      }
      if (group.last + 1 >= tokens.length) {
        playing = false
        o.onEnd()
      } else {
        speakFrom(group.last + 1)
      }
    }
    u.onerror = () => {
      if (mine !== generation) return
      clearTimers()
      playing = false
      o.onStop?.()
    }

    emit(startIndex)
    synth.speak(u)
    timers.push(setTimer(startClock, START_FALLBACK_MS))
  }

  function play(fromIndex: number) {
    generation++
    clearTimers()
    synth.cancel()
    playing = true
    speakFrom(fromIndex)
  }

  function halt() {
    generation++
    clearTimers()
    playing = false
    synth.cancel()
  }

  const restartIfPlaying = () => {
    if (playing) play(Math.max(0, lastWord))
  }

  return {
    play,
    pause: halt,
    stop() {
      halt()
      lastWord = -1
    },
    jumpTo: play,
    setRate(r) {
      rate = r
      restartIfPlaying()
    },
    setVoice(v) {
      voice = v
      restartIfPlaying()
    },
  }
}
