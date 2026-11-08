import { afterEach, describe, expect, it, vi } from 'vitest'
import { FakeSynth, fakeVoice } from '../test/fakeSpeech'
import { loadVoices, pickVoice } from './voices'

const en = fakeVoice('Alex', 'en-US')
const esAR = fakeVoice('Paulina', 'es-AR')
const esES = fakeVoice('Monica', 'es-ES')

afterEach(() => vi.useRealTimers())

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

describe('loadVoices', () => {
  it('resolves immediately when voices are already there', async () => {
    const synth = new FakeSynth()
    synth.voices = [esAR]
    expect(await loadVoices(synth.asSynth())).toEqual([esAR])
  })

  it('picks up voices that arrive late through voiceschanged', async () => {
    vi.useFakeTimers()
    const synth = new FakeSynth()
    const pending = loadVoices(synth.asSynth(), 1500)
    synth.fireVoicesChanged([esES])
    expect(await pending).toEqual([esES])
  })

  it('resolves [] after the timeout when none ever arrive', async () => {
    vi.useFakeTimers()
    const pending = loadVoices(new FakeSynth().asSynth(), 1500)
    await vi.advanceTimersByTimeAsync(1500)
    expect(await pending).toEqual([])
  })
})
