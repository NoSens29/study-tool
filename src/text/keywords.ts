import type { Token } from '../domain/types'
import { STOPWORDS_ES } from './stopwords-es'
import { normalizeWord } from './tokenize'

export { normalizeWord }

/** At most this share of the tokens gets bold, but never fewer than MIN_BOLD tokens. */
const MAX_SHARE = 0.2
const MIN_BOLD = 8

interface Candidate {
  word: string
  count: number
  priority: 1 | 2 | 3
}

/**
 * Picks the words to bold in "key words" mode, free and local:
 *   1. words the source already emphasized (headings, **bold**),
 *   2. words repeated at least twice with 4+ letters,
 *   3. very long words (10+ letters).
 * Stopwords are never bold. Lower priority numbers are filled first.
 */
export function findKeywords(tokens: Token[]): Set<string> {
  const counts = new Map<string, number>()
  const emphasized = new Set<string>()
  for (const t of tokens) {
    const w = normalizeWord(t.text)
    if (!w || STOPWORDS_ES.has(w)) continue
    counts.set(w, (counts.get(w) ?? 0) + 1)
    if (t.emphasized) emphasized.add(w)
  }

  const candidates: Candidate[] = []
  for (const [word, count] of counts) {
    const len = [...word].length
    if (emphasized.has(word)) candidates.push({ word, count, priority: 1 })
    else if (count >= 2 && len >= 4) candidates.push({ word, count, priority: 2 })
    else if (len >= 10) candidates.push({ word, count, priority: 3 })
  }
  candidates.sort((a, b) => a.priority - b.priority || b.count - a.count || b.word.length - a.word.length)

  const budget = Math.max(MIN_BOLD, Math.floor(tokens.length * MAX_SHARE))
  const chosen = new Set<string>()
  let used = 0
  for (const c of candidates) {
    if (used + c.count > budget) continue
    chosen.add(c.word)
    used += c.count
  }
  return chosen
}
