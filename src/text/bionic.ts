/**
 * Splits a word for "bionic" reading: [bold part, rest]. Leading punctuation
 * stays with the bold part; trailing punctuation stays with the rest.
 * Words of up to 3 letters get 1 bold letter, longer ones get half (rounded up).
 */
export function bionicSplit(word: string): [bold: string, rest: string] {
  const chars = [...word]
  const letters = chars.filter((c) => /[\p{L}\p{N}]/u.test(c)).length
  if (letters === 0) return [word, '']
  const boldLetters = letters <= 3 ? 1 : Math.ceil(letters / 2)
  let seen = 0
  for (let i = 0; i < chars.length; i++) {
    if (/[\p{L}\p{N}]/u.test(chars[i])) seen++
    if (seen === boldLetters) return [chars.slice(0, i + 1).join(''), chars.slice(i + 1).join('')]
  }
  return [word, '']
}
