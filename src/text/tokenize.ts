import type { Token } from '../domain/types'

/** Lowercase and strip leading/trailing punctuation (including ¿ ¡ « » quotes). */
export function normalizeWord(w: string): string {
  return w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
}

const SENTENCE_END = /[.?!…]+["'”’»)\]]*$/u

export function tokenize(text: string, emphasized: string[] = []): Token[] {
  const emph = new Set(emphasized.map(normalizeWord))
  const tokens: Token[] = []
  let sentence = 0
  let pendingBreak = false
  let prevEnd = 0

  for (const m of text.matchAll(/\S+/g)) {
    const start = m.index ?? 0
    if (tokens.length > 0 && /\n[ \t]*\n/.test(text.slice(prevEnd, start))) pendingBreak = true
    if (pendingBreak) {
      sentence++
      pendingBreak = false
    }
    const word = m[0]
    tokens.push({
      text: word,
      index: tokens.length,
      sentence,
      emphasized: emph.has(normalizeWord(word)),
    })
    if (SENTENCE_END.test(word)) pendingBreak = true
    prevEnd = start + word.length
  }
  return tokens
}

/** Index of the first token that belongs to the same sentence as `index`. */
export function sentenceStart(tokens: Token[], index: number): number {
  const target = tokens[index]?.sentence
  let i = index
  while (i > 0 && tokens[i - 1].sentence === target) i--
  return i
}
