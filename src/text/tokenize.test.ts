import { describe, expect, it } from 'vitest'
import { sentenceStart, tokenize } from './tokenize'

describe('tokenize', () => {
  it('splits words and numbers sentences, keeping Spanish punctuation on the word', () => {
    const t = tokenize('¿Qué es un riesgo? Es algo. Otro')
    expect(t.map((x) => x.text)).toEqual(['¿Qué', 'es', 'un', 'riesgo?', 'Es', 'algo.', 'Otro'])
    expect(t.map((x) => x.sentence)).toEqual([0, 0, 0, 0, 1, 1, 2])
  })

  it('treats blank lines as sentence breaks', () => {
    expect(tokenize('Título\n\nTexto')[1].sentence).toBe(1)
  })

  it('marks emphasized tokens ignoring case and punctuation', () => {
    expect(tokenize('El Riesgo.', ['riesgo'])[1].emphasized).toBe(true)
  })

  it('numbers token indexes from zero', () => {
    expect(tokenize('a b c').map((x) => x.index)).toEqual([0, 1, 2])
  })

  it('sentenceStart finds the first token of the sentence', () => {
    const t = tokenize('A b c. D e f.')
    expect(sentenceStart(t, 5)).toBe(3)
    expect(sentenceStart(t, 1)).toBe(0)
  })

  it('returns [] for whitespace', () => {
    expect(tokenize('  \n ')).toEqual([])
  })
})
