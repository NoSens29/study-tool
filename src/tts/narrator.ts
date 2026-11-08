import type { Token } from '../domain/types'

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

/** If no per-word event arrives this long after a sentence starts, estimate word timing instead. */
const BOUNDARY_WAIT_MS = 600
const BASE_WORDS_PER_MINUTE = 170

const letterCount = (w: string) => [...w].filter((c) => /\p{L}/u.test(c)).length

/** Estimated time one word takes to be spoken at the given voice rate. */
function estimateMs(token: Token, rate: number): number {
  return (60000 / (BASE_WORDS_PER_MINUTE * rate)) * (0.6 + (0.4 * letterCount(token.text)) / 5)
}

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
    u.rate = rate

    let boundarySeen = false
    let startedAt = 0

    const beginEstimating = () => {
      if (boundarySeen || mine !== generation) return
      const elapsed = now() - startedAt
      const starts: number[] = []
      let acc = 0
      for (const t of slice) {
        starts.push(acc)
        acc += estimateMs(t, rate)
      }
      let due = 0
      starts.forEach((s, k) => {
        if (s <= elapsed) due = k
      })
      emit(startIndex + due)
      for (let k = due + 1; k < slice.length; k++) {
        timers.push(setTimer(() => emit(startIndex + k), starts[k] - elapsed))
      }
    }

    u.onstart = () => {
      if (mine !== generation) return
      startedAt = now()
      timers.push(setTimer(beginEstimating, BOUNDARY_WAIT_MS))
    }
    u.onboundary = (e) => {
      if (mine !== generation || (e.name && e.name !== 'word')) return
      boundarySeen = true
      clearTimers()
      let k = 0
      charStarts.forEach((c, i) => {
        if (c <= e.charIndex) k = i
      })
      emit(startIndex + k)
    }
    u.onend = () => {
      if (mine !== generation) return
      clearTimers()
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
