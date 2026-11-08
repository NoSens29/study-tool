import { describe, expect, it } from 'vitest'
import { addDays, localDate } from './dates'

describe('dates', () => {
  it('uses the local calendar day, not UTC', () => {
    expect(localDate(new Date(2026, 10, 7, 23, 30))).toBe('2026-11-07')
    expect(localDate(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01')
  })

  it('addDays crosses months and years', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
})
