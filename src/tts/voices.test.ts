import { describe, expect, it } from 'vitest'
import { FakeSynth, fakeVoice } from '../test/fakeSpeech'
import { pickVoice, watchVoices } from './voices'

const en = fakeVoice('Alex', 'en-US')
const esAR = fakeVoice('Paulina', 'es-AR')
const esES = fakeVoice('Monica', 'es-ES')


describe('pickVoice', () => {
  it('prefers the stored voice', () => {
    expect(pickVoice([en, esAR, esES], 'Monica')).toBe(esES)
  })
  it('falls back to the first Spanish voice, then to any voice, then to null', () => {
    expect(pickVoice([en, esAR, esES], null)).toBe(esAR)
    expect(pickVoice([en], null)).toBe(en)
    expect(pickVoice([], null)).toBeNull()
  })
  it('ignores a stored voice that no longer exists', () => {
    expect(pickVoice([en, esES], 'Gone')).toBe(esES)
  })
})

describe('watchVoices', () => {
  it('reports voices that are already there', () => {
    const synth = new FakeSynth()
    synth.voices = [esAR]
    const got: SpeechSynthesisVoice[][] = []
    watchVoices(synth.asSynth(), (v) => got.push(v))
    expect(got).toEqual([[esAR]])
  })

  it('keeps listening, so voices that arrive long after page load are still reported', () => {
    const synth = new FakeSynth()
    const got: SpeechSynthesisVoice[][] = []
    watchVoices(synth.asSynth(), (v) => got.push(v))
    expect(got).toEqual([])
    synth.fireVoicesChanged([esES])
    expect(got).toEqual([[esES]])
  })

  it('stops reporting after unsubscribe', () => {
    const synth = new FakeSynth()
    const got: SpeechSynthesisVoice[][] = []
    const stop = watchVoices(synth.asSynth(), (v) => got.push(v))
    stop()
    synth.fireVoicesChanged([esES])
    expect(got).toEqual([])
  })
})
