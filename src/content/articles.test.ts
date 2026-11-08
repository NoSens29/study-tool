import { describe, expect, it } from 'vitest'
import { ARTICLES } from './articles'

describe('ARTICLES', () => {
  it('has secure, unique links', () => {
    expect(ARTICLES.length).toBeGreaterThanOrEqual(6)
    for (const a of ARTICLES) {
      expect(a.url.startsWith('https://')).toBe(true)
      expect(a.title.trim()).not.toBe('')
      expect(a.source.trim()).not.toBe('')
    }
    expect(new Set(ARTICLES.map((a) => a.url)).size).toBe(ARTICLES.length)
  })

  it('prefers Spanish: at least half are in Spanish', () => {
    expect(ARTICLES.filter((a) => a.lang === 'es').length).toBeGreaterThanOrEqual(ARTICLES.length / 2)
  })

  it('lists Spanish articles first', () => {
    const langs = ARTICLES.map((a) => a.lang)
    expect(langs).toEqual([...langs].sort((a, b) => (a === b ? 0 : a === 'es' ? -1 : 1)))
  })
})
