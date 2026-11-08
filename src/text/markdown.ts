import { normalizeWord } from './tokenize'

export interface CleanText {
  text: string
  /** Lowercase words taken from headings and **bold** text. */
  emphasized: string[]
}

const END_PUNCT = /[.?!:;…]$/

/** Symbols a speech synthesizer would read aloud; none may survive cleaning. */
const FORBIDDEN = /[#*`|[\]<>$\\=+~^{}]/g

function terminate(s: string): string {
  const t = s.trim()
  return t === '' || END_PUNCT.test(t) ? t : t + '.'
}

export function cleanMarkdown(md: string): CleanText {
  const emphasized = new Set<string>()
  const addEmphasis = (s: string) => {
    for (const w of s.split(/\s+/)) {
      const n = normalizeWord(w)
      if (n) emphasized.add(n)
    }
  }

  let src = md.replace(/\r\n?/g, '\n')
  src = src.replace(/^---\n[\s\S]*?\n---[ \t]*(\n|$)/, '')
  src = src.replace(/<!--[\s\S]*?-->/g, '')
  src = src.replace(/^[ \t]*(```|~~~)[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm, '\n@@CODE@@\n')

  const inline = (line: string): string =>
    line
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2')
      .replace(/\[\[([^\]#|]*)(?:#[^\]|]*)?\]\]/g, '$1')
      .replace(/(\*\*|__)(.+?)\1/g, (_, _m, inner: string) => {
        addEmphasis(inner)
        return inner
      })
      .replace(/(\*|_)(.+?)\1/g, '$2')
      .replace(/~~(.+?)~~/g, '$1')
      .replace(/`([^`]*)`/g, '$1')

  const blocks: string[] = []
  let para: string[] = []
  const flush = () => {
    if (para.length) blocks.push(para.join(' '))
    para = []
  }
  const own = (s: string) => {
    flush()
    const t = terminate(s)
    if (t) blocks.push(t)
  }

  for (const raw of src.split('\n')) {
    let line = raw.trim()
    if (line === '') {
      flush()
      continue
    }
    if (line === '@@CODE@@') {
      own('Bloque de código.')
      continue
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      flush()
      continue
    }
    const heading = line.match(/^#{1,6}\s+(.*?)\s*#*$/)
    if (heading) {
      const text = inline(heading[1])
      addEmphasis(text)
      own(text)
      continue
    }
    const callout = line.match(/^>+\s*\[![^\]]*\][+-]?\s*(.*)$/)
    if (callout) {
      own(inline(callout[1]))
      continue
    }
    line = line.replace(/^>+\s?/, '')
    if (/^\|?[\s:|-]+\|?$/.test(line) && line.includes('-')) continue
    if (/^\|.*\|$/.test(line)) {
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => inline(c.trim()))
        .filter(Boolean)
      own(cells.join(', '))
      continue
    }
    const item = line.match(/^(?:[-*+]|\d+[.)])\s+(.*)$/)
    if (item) {
      own(inline(item[1]))
      continue
    }
    para.push(inline(line))
  }
  flush()

  const text = blocks
    .map((b) => b.replace(/_/g, ' ').replace(FORBIDDEN, '').replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n')

  return { text, emphasized: [...emphasized] }
}
