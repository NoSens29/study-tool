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

  it('follows word boundary events', () => {
    const { synth, words, narrator } = setup('Hola mundo.')
    narrator.play(0)
    synth.start()
    synth.boundary(0)
    synth.boundary(5) // "mundo" starts at char 5
    expect(words).toEqual([0, 1])
  })

  it('moves the highlight by estimated timing from the moment speech starts, with no events needed', () => {
    const { synth, words, narrator } = setup('Uno dos tres.')
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(100)
    expect(words).toEqual([0])
    vi.advanceTimersByTime(900)
    expect(words).toEqual([0, 1, 2])
  })

  it('a boundary event pins the highlight at once and the estimate never walks it backwards', () => {
    const { synth, words, narrator } = setup('Uno dos tres cuatro cinco seis.')
    narrator.play(0)
    synth.start()
    synth.boundary(13) // "cuatro" starts at char 13, long before the estimate gets there
    expect(words).toEqual([0, 3])
    synth.boundary(4) // a late "dos" must not drag the highlight back
    vi.advanceTimersByTime(60000)
    expect(words).toEqual([0, 3, 4, 5])
  })

  it('learns a faster voice from the events and speeds the highlight up', () => {
    const { synth, words, narrator } = setup('Uno dos tres cuatro cinco seis.')
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(148) // half of the 296 ms estimated for "Uno"
    synth.boundary(4) // "dos" is reached in half the estimated time
    expect(words).toEqual([0, 1])
    vi.advanceTimersByTime(250)
    expect(words).toEqual([0, 1]) // "tres" would be due ~296 ms after the boundary at the old pace
    vi.advanceTimersByTime(100)
    expect(words).toContain(2)
  })

  it('keeps the learned pace for the next sentence', () => {
    const { synth, words, narrator } = setup('Uno dos tres cuatro. Cinco seis siete ocho.')
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(148)
    synth.boundary(4)
    synth.end()
    const base = words.length // includes "Cinco", shown as the sentence begins
    synth.start()
    vi.advanceTimersByTime(600) // "seis" (~265 ms) and "siete" (~530 ms) are due at the learned pace; only "seis" at the default
    expect(words.slice(base)).toEqual([5, 6])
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
    synth.boundary(5)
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
