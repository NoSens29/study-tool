import { describe, expect, it } from 'vitest'
import { currentStreak, longestStreak } from './streak'

describe('currentStreak', () => {
  it('counts consecutive days ending today', () => {
    expect(currentStreak(['2026-11-05', '2026-11-06', '2026-11-07'], '2026-11-07')).toBe(3)
  })
  it('stays alive through today if yesterday was studied', () => {
    expect(currentStreak(['2026-11-05', '2026-11-06'], '2026-11-07')).toBe(2)
  })
  it('resets to 0 after a missed day', () => {
    expect(currentStreak(['2026-11-04', '2026-11-05'], '2026-11-07')).toBe(0)
  })
  it('ignores duplicate dates and order', () => {
    expect(currentStreak(['2026-11-07', '2026-11-06', '2026-11-07'], '2026-11-07')).toBe(2)
  })
  it('is 0 with no study days', () => {
    expect(currentStreak([], '2026-11-07')).toBe(0)
  })
})

describe('longestStreak', () => {
  it('finds the longest run', () => {
    expect(longestStreak(['2026-01-01', '2026-01-02', '2026-01-03', '2026-02-01'])).toBe(3)
  })
  it('is 0 with no study days', () => {
    expect(longestStreak([])).toBe(0)
  })
})
