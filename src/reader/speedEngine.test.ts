import { describe, expect, it } from 'vitest'
import { tokenize } from '../text/tokenize'
import {
  faster, initSpeed, pause, play, repeatPhrase, slower, tick, WPM, wordDurationMs,
} from './speedEngine'

const toks = tokenize('Uno dos tres. Cuatro cinco seis.')

describe('speed engine', () => {
  it('has the spec defaults', () => {
    expect(WPM).toEqual({ default: 200, step: 25, min: 100, max: 1000 })
  })

  it('advances one word per 60000/wpm ms', () => {
    let s = play(initSpeed(200), 0)
    s = tick(s, toks, 299)
    expect(s.index).toBe(0)
    s = tick(s, toks, 300)
    expect(s.index).toBe(1)
  })

  it('holds twice as long at sentence end', () => {
    let s = play(initSpeed(200, 2), 0)
    s = tick(s, toks, 599)
    expect(s.index).toBe(2)
    s = tick(s, toks, 600)
    expect(s.index).toBe(3)
    expect(wordDurationMs(toks[2], 200, true)).toBe(600)
    expect(wordDurationMs(toks[0], 200, false)).toBe(300)
  })

  it('catches up multiple words after a long gap', () => {
    let s = play(initSpeed(200), 0)
    s = tick(s, toks, 1200) // 300 + 300 + 600 (sentence end)
    expect(s.index).toBe(3)
  })

  it('does not advance while paused', () => {
    let s = play(initSpeed(200), 0)
    s = pause(s)
    expect(tick(s, toks, 100000).index).toBe(0)
  })

  it('finishes at the last token', () => {
    let s = play(initSpeed(200), 0)
    for (let t = 500; t <= 20000; t += 500) s = tick(s, toks, t)
    expect(s).toMatchObject({ finished: true, playing: false, index: toks.length - 1 })
  })

  it('does not skip text after a long suspension (locked phone) and carries on from the resume time', () => {
    const resumedAt = 30 * 60_000
    const s = tick(play(initSpeed(200), 0), toks, resumedAt)
    expect(s).toMatchObject({ index: 0, playing: true, finished: false })
    expect(tick(s, toks, resumedAt + 300).index).toBe(1)
  })

  it('faster and slower step by 25 and clamp to 100..1000', () => {
    expect(faster(initSpeed(200)).wpm).toBe(225)
    expect(faster(initSpeed(1000)).wpm).toBe(1000)
    expect(slower(initSpeed(200)).wpm).toBe(175)
    expect(slower(initSpeed(100)).wpm).toBe(100)
  })

  it('repeatPhrase pauses, jumps to the sentence start and drops speed 10%', () => {
    const playing = { ...play(initSpeed(300), 0), index: 4 }
    expect(repeatPhrase(playing, toks)).toMatchObject({ index: 3, wpm: 270, playing: false })
    expect(repeatPhrase({ ...initSpeed(250), index: 1 }, toks).wpm).toBe(225)
    expect(repeatPhrase({ ...initSpeed(105), index: 0 }, toks).wpm).toBe(100)
  })

  it('repeatPhrase after the end lets the reader continue again', () => {
    let done = play(initSpeed(200), 0)
    for (let t = 500; t <= 20000; t += 500) done = tick(done, toks, t)
    expect(done.finished).toBe(true)
    expect(repeatPhrase(done, toks).finished).toBe(false)
  })

  it('handles an empty text without crashing', () => {
    const s = tick(play(initSpeed(200), 0), [], 5000)
    expect(s.finished).toBe(true)
  })
})
