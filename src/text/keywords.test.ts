import { describe, expect, it } from 'vitest'
import { findKeywords, normalizeWord } from './keywords'
import { tokenize } from './tokenize'

const sample =
  'El sistema de información procesa datos. El sistema almacena datos para la organización. Interoperabilidad.'

describe('findKeywords', () => {
  const t = tokenize(sample, ['información'])

  it('bolds emphasized, repeated and long words', () => {
    const k = findKeywords(t)
    expect(k.has('información')).toBe(true)
    expect(k.has('sistema')).toBe(true)
    expect(k.has('datos')).toBe(true)
    expect(k.has('interoperabilidad')).toBe(true)
  })

  it('never bolds Spanish stopwords, even when emphasized', () => {
    const k = findKeywords(tokenize(sample, ['de', 'el']))
    for (const w of ['el', 'de', 'la', 'para']) expect(k.has(w)).toBe(false)
  })

  it('bolds at most 20% of tokens on long texts', () => {
    const words = ['riesgo', 'control', 'auditoría', 'sistema', 'proceso', 'recurso', 'dato', 'gestión']
    const long = Array.from({ length: 200 }, (_, i) => words[i % words.length]).join(' ')
    const tokens = tokenize(long)
    const k = findKeywords(tokens)
    const bolded = tokens.filter((x) => k.has(normalizeWord(x.text))).length
    expect(bolded).toBeGreaterThan(0)
    expect(bolded).toBeLessThanOrEqual(40)
  })

  it('returns an empty set for no tokens', () => {
    expect(findKeywords([]).size).toBe(0)
  })
})

describe('normalizeWord', () => {
  it('lowercases and strips punctuation', () => {
    expect(normalizeWord('¿Qué?')).toBe('qué')
    expect(normalizeWord('Riesgo.')).toBe('riesgo')
  })
})
