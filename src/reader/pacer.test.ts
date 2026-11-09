import { describe, expect, it } from 'vitest'
import { advance, pacerMode, PACER } from './pacer'

describe('pacerMode', () => {
  it('uses the voice and a one-word highlight below 325 wpm', () => {
    expect(PACER).toEqual({ silentFrom: 325, twoLinesFrom: 400 })
    expect(pacerMode(85)).toBe('voice')
    expect(pacerMode(324)).toBe('voice')
  })
  it('turns the voice off and highlights one line from 325 wpm', () => {
    expect(pacerMode(325)).toBe('line')
    expect(pacerMode(399)).toBe('line')
  })
  it('highlights two lines from 400 wpm', () => {
    expect(pacerMode(400)).toBe('lines2')
    expect(pacerMode(1700)).toBe('lines2')
  })
})

describe('advance', () => {
  it('moves by elapsed time at the given words per minute', () => {
    expect(advance(10, 1000, 600)).toBe(20) // 600 wpm = 10 words a second
    expect(advance(0, 150, 400)).toBeCloseTo(1)
  })
  it('stays on the same word after a long gap (locked phone, background tab)', () => {
    expect(advance(10, 5000, 600)).toBe(10)
  })
})
