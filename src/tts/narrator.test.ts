import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeSynth, FakeUtterance, fakeVoice } from '../test/fakeSpeech'
import { tokenize } from '../text/tokenize'
import { createNarrator } from './narrator'

const voice = fakeVoice('Paulina', 'es-AR')

function setup(text: string, rate = 1) {
  const synth = new FakeSynth()
  const words: number[] = []
  let ended = 0
  let stopped = 0
  const tokens = tokenize(text)
  const narrator = createNarrator({
    synth: synth.asSynth(),
    tokens,
    voice,
    rate,
    onWord: (i) => words.push(i),
    onEnd: () => ended++,
    onStop: () => stopped++,
  })
  return { synth, words, tokens, narrator, ended: () => ended, stopped: () => stopped }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('narrator', () => {
  it('speaks one sentence at a time with the chosen voice and rate', () => {
    const { synth, narrator } = setup('Hola mundo. Otra frase.', 1.5)
    narrator.play(0)
    expect(synth.spoken.map((u) => u.text)).toEqual(['Hola mundo.'])
    expect(synth.current).toMatchObject({ rate: 1.5, voice, lang: 'es-AR' })
  })

  it('marks one word every 60000/wpm ms from the moment speech starts (170 wpm at rate 1)', () => {
    const { synth, words, narrator } = setup('Uno dos tres cuatro.')
    narrator.play(0)
    synth.start()
    expect(words).toEqual([0])
    vi.advanceTimersByTime(340)
    expect(words).toEqual([0])
    vi.advanceTimersByTime(20) // ≈353 ms
    expect(words).toEqual([0, 1])
    vi.advanceTimersByTime(700) // ≈1059 ms
    expect(words).toEqual([0, 1, 2, 3])
  })

  it('the highlight follows the chosen wpm: twice the rate, twice as fast', () => {
    const { synth, words, narrator } = setup('Uno dos tres cuatro.', 2)
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(177) // 60000 / 340 = 176.5 ms a word
    expect(words).toEqual([0, 1])
  })

  it('ignores the voice\'s own word events: they are never used to place the highlight', () => {
    const { synth, words, narrator } = setup('Uno dos tres cuatro cinco seis.')
    narrator.play(0)
    synth.start()
    synth.boundary(13) // "cuatro"
    expect(words).toEqual([0])
    vi.advanceTimersByTime(60000)
    expect(words).toEqual([0, 1, 2, 3, 4, 5])
  })

  it('starts the clock by itself if the browser never reports that speech started', () => {
    const { words, narrator } = setup('Uno dos tres.')
    narrator.play(0)
    vi.advanceTimersByTime(2000)
    expect(words).toEqual([0, 1, 2])
  })

  it('does not run ahead into the next sentence: the last word waits for the voice to finish', () => {
    const { synth, words, narrator } = setup('Uno dos. Tres cuatro.')
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(60000)
    expect(words).toEqual([0, 1])
    synth.end()
    expect(words.at(-1)).toBe(2)
  })

  it('speeds the voice up for the next sentence when it ran slower than the chosen wpm', () => {
    const { synth, narrator } = setup('Uno dos tres. Cuatro cinco seis.')
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(2118) // 3 words should take 1059 ms: the voice took twice that
    synth.end()
    expect(synth.current?.rate).toBeCloseTo(Math.SQRT2, 1)
  })

  it('slows the voice down for the next sentence when it ran faster than the chosen wpm', () => {
    const { synth, narrator } = setup('Uno dos tres. Cuatro cinco seis.')
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(530) // half of 1059 ms
    synth.end()
    expect(synth.current?.rate).toBeCloseTo(Math.SQRT1_2, 1)
  })

  it('does not calibrate from one- or two-word sentences, which are too noisy', () => {
    const { synth, narrator } = setup('Sí. No. Tal vez. Quizás.')
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(3000)
    synth.end()
    expect(synth.current?.rate).toBe(1)
  })

  it('moves to the next sentence when one ends', () => {
    const { synth, words, narrator } = setup('Hola mundo. Otra frase.')
    narrator.play(0)
    synth.start()
    synth.end()
    expect(synth.spoken.map((u) => u.text)).toEqual(['Hola mundo.', 'Otra frase.'])
    expect(words.at(-1)).toBe(2)
  })

  it('calls onEnd after the last sentence', () => {
    const { synth, ended, narrator } = setup('Hola mundo. Otra frase.')
    narrator.play(0)
    synth.end()
    expect(ended()).toBe(0)
    synth.end()
    expect(ended()).toBe(1)
  })

  it('jumpTo cancels the current speech and continues from that word', () => {
    const { synth, words, narrator } = setup('Uno dos tres. Cuatro cinco seis.')
    narrator.play(0)
    narrator.jumpTo(4)
    expect(synth.cancelCount).toBeGreaterThan(0)
    expect(synth.current?.text).toBe('cinco seis.')
    expect(words.at(-1)).toBe(4)
  })

  it('ignores events from an utterance that was cancelled', () => {
    const { synth, ended, narrator } = setup('Hola mundo. Otra frase.')
    narrator.play(0)
    const stale = synth.current
    narrator.pause()
    synth.end(stale) // browsers fire end/error when cancelling
    expect(synth.spoken).toHaveLength(1)
    expect(ended()).toBe(0)
  })

  it('pause stops speech and play resumes from the given word', () => {
    const { synth, words, narrator } = setup('Uno dos tres.')
    narrator.play(0)
    narrator.pause()
    vi.advanceTimersByTime(60000)
    expect(words).toEqual([0])
    narrator.play(1)
    expect(synth.current?.text).toBe('dos tres.')
  })

  it('setRate re-speaks from the current word at the new rate', () => {
    const { synth, narrator } = setup('Hola mundo. Otra frase.')
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(400) // "mundo." is now marked
    narrator.setRate(2)
    expect(synth.current).toMatchObject({ text: 'mundo.', rate: 2 })
  })

  it('reports a real speech failure so the screen can stop showing "playing"', () => {
    const { synth, stopped, narrator } = setup('Hola mundo.')
    narrator.play(0)
    synth.error()
    expect(stopped()).toBe(1)
  })

  it('does not report the error browsers raise when we cancel on purpose', () => {
    const { synth, stopped, narrator } = setup('Hola mundo. Otra frase.')
    narrator.play(0)
    const old = synth.current
    narrator.pause()
    synth.error(old)
    expect(stopped()).toBe(0)
  })

  it('does nothing for empty text', () => {
    const { synth, ended, narrator } = setup('   ')
    narrator.play(0)
    expect(synth.spoken).toHaveLength(0)
    expect(ended()).toBe(1)
  })
})
