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

  it('falls back to estimated timing when no boundary events arrive', () => {
    const { synth, words, narrator } = setup('Uno dos tres.')
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(599)
    expect(words).toEqual([0])
    vi.advanceTimersByTime(1) // fallback kicks in at 600 ms and catches up to the due word
    expect(words.at(-1)).toBe(2)
  })

  it('stops estimating once real boundary events show up late', () => {
    const { synth, words, narrator } = setup('Uno dos tres cuatro cinco seis siete ocho nueve.')
    narrator.play(0)
    synth.start()
    vi.advanceTimersByTime(700)
    synth.boundary(8) // "tres" starts at char 8
    const before = words.length
    vi.advanceTimersByTime(60000)
    expect(words.slice(before - 1)).toEqual([2])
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
