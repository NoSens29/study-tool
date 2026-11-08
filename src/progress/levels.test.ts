import { describe, expect, it } from 'vitest'
import { daysToNextLevel, helperLevels, levelFor, nextLevel } from './levels'

describe('levelFor', () => {
  it.each([
    [0, 'off'], [1, 'simple'], [4, 'simple'], [5, 'copper'], [10, 'silver'], [15, 'gold'],
    [19, 'gold'], [20, 'platinum'], [44, 'cosmic'], [45, 'legend-1'], [50, 'legend-2'],
  ])('level for %i days is %s', (days, id) => {
    expect(levelFor(days).id).toBe(id)
  })

  it('marks levels from 20 days as secret and names them in Spanish', () => {
    expect(levelFor(19).secret).toBe(false)
    expect(levelFor(20)).toMatchObject({ secret: true, name: 'Platino' })
    expect(levelFor(50).name).toBe('Leyenda II')
  })
})

describe('helperLevels', () => {
  it('shows every public level and exactly one hidden secret ahead of the user', () => {
    const h = helperLevels(12)
    expect(h.filter((l) => !l.secret).map((l) => l.id)).toEqual(['off', 'simple', 'copper', 'silver', 'gold'])
    const secrets = h.filter((l) => l.secret)
    expect(secrets).toHaveLength(1)
    expect(secrets[0].hidden).toBe(true)
  })

  it('reveals secret levels that were reached', () => {
    const secrets = helperLevels(27).filter((l) => l.secret)
    expect(secrets.map((l) => [l.id, l.hidden])).toEqual([
      ['platinum', false],
      ['emerald', false],
      ['diamond', true],
    ])
  })
})

describe('daysToNextLevel', () => {
  it('counts days until the next level starts', () => {
    expect(daysToNextLevel(7)).toBe(3)
    expect(daysToNextLevel(0)).toBe(1)
    expect(daysToNextLevel(45)).toBe(5)
  })
  it('nextLevel returns the level after the current one', () => {
    expect(nextLevel(7).id).toBe('silver')
    expect(nextLevel(46).id).toBe('legend-2')
  })
})
