const PAGE_NUMBER = /^(p(á|a)gina\s*)?\d+(\s*(de|\/)\s*\d+)?$/i

/**
 * Joins per-page lines into one text, dropping bare page numbers and, when the
 * document has 3+ pages, lines repeated on at least half of the pages
 * (running headers and footers).
 */
export function stripRepeatedLines(pages: string[][]): string {
  const cleaned = pages.map((lines) =>
    lines.map((l) => l.trim()).filter((l) => l !== '' && !PAGE_NUMBER.test(l)),
  )
  const repeated = new Set<string>()
  if (cleaned.length >= 3) {
    const pagesWith = new Map<string, number>()
    for (const lines of cleaned) {
      for (const l of new Set(lines)) pagesWith.set(l, (pagesWith.get(l) ?? 0) + 1)
    }
    for (const [line, n] of pagesWith) if (n >= cleaned.length / 2) repeated.add(line)
  }
  return cleaned
    .flat()
    .filter((l) => !repeated.has(l))
    .join('\n')
}

/** Extracts the text of a text-based PDF. Returns '' when the PDF has no text layer. */
export async function extractPdfText(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = pdfjs.getDocument({ data: new Uint8Array(data.slice(0)), verbosity: 0 })
  const doc = await task.promise
  const pages: string[][] = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const content = await page.getTextContent()
    const lines: string[] = []
    let current = ''
    let lastY: number | null = null
    for (const item of content.items) {
      if (!('str' in item)) continue
      const y = item.transform[5] as number
      if (lastY !== null && Math.abs(y - lastY) > 2 && current.trim() !== '') {
        lines.push(current)
        current = ''
      }
      current += item.str
      lastY = y
      if (item.hasEOL) {
        lines.push(current)
        current = ''
      }
    }
    if (current.trim() !== '') lines.push(current)
    pages.push(lines)
  }
  await task.destroy()
  return stripRepeatedLines(pages)
}
