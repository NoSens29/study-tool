import { describe, expect, it } from 'vitest'
import { bionicSplit } from './bionic'

describe('bionicSplit', () => {
  it.each([
    ['de', ['d', 'e']],
    ['sistema', ['sist', 'ema']],
    ['¿Qué', ['¿Q', 'ué']],
    ['a', ['a', '']],
    ['riesgo,', ['rie', 'sgo,']],
    ['—', ['—', '']],
  ])('splits %s', (word, expected) => {
    expect(bionicSplit(word)).toEqual(expected)
  })
})
