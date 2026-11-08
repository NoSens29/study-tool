import { describe, expect, it } from 'vitest'
import { memoryScore } from './memory'

describe('memoryScore', () => {
  it('is null with no answers', () => {
    expect(memoryScore([])).toBeNull()
  })
  it('averages good=100, regular=50, bad=0', () => {
    expect(memoryScore(['good', 'bad'])).toBe(50)
    expect(memoryScore(['good', 'regular', 'regular'])).toBe(67)
  })
  it('only looks at the last 10 answers', () => {
    expect(memoryScore([...Array(10).fill('bad'), ...Array(10).fill('good')])).toBe(100)
  })
})
