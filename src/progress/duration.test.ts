import { describe, expect, it } from 'vitest'
import { formatDuration } from './duration'

describe('formatDuration', () => {
  it.each([
    [0, '0 min'],
    [20_000, '0 min'],
    [30 * 60_000, '30 min'],
    [60 * 60_000, '1 h'],
    [65 * 60_000, '1 h 5 min'],
    [150 * 60_000, '2 h 30 min'],
  ])('%i ms → %s', (ms, out) => expect(formatDuration(ms)).toBe(out))
})
