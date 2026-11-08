import { describe, expect, it } from 'vitest'
import { cleanMarkdown } from './markdown'

const md = `---
tags: x
---
# Gestión de riesgos

Un **riesgo** es [algo](http://x) y [[nota|otra cosa]].

> [!tip] Trampa
> cuidado

| A | B |
|---|---|
| uno | dos |

- item

\`\`\`php
$a = 1;
\`\`\`

Usa \`código\` <!-- c -->`

describe('cleanMarkdown', () => {
  it('removes every markdown symbol', () => {
    const { text } = cleanMarkdown(md)
    for (const ch of ['#', '*', '|', '`', '[', ']', '>', '<', '$', '=']) {
      expect(text).not.toContain(ch)
    }
  })

  it('keeps readable content', () => {
    const { text } = cleanMarkdown(md)
    expect(text).toContain('Gestión de riesgos')
    expect(text).toContain('algo')
    expect(text).toContain('otra cosa')
    expect(text).toContain('Trampa')
    expect(text).toContain('uno, dos')
    expect(text).toContain('Bloque de código.')
    expect(text).not.toContain('tags')
  })

  it('collects headings and bold as emphasized', () => {
    expect(cleanMarkdown(md).emphasized).toEqual(
      expect.arrayContaining(['gestión', 'riesgos', 'riesgo']),
    )
  })

  it('returns empty text for empty input', () => {
    expect(cleanMarkdown('   \n').text).toBe('')
  })
})
