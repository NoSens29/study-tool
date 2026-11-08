// @vitest-environment node
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { extractPdfText, stripRepeatedLines } from './pdf'

async function makePdf(pages: string[][]): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (const lines of pages) {
    const page = doc.addPage([400, 400])
    lines.forEach((line, i) => page.drawText(line, { x: 20, y: 360 - i * 20, size: 12, font }))
  }
  const bytes = await doc.save()
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

describe('stripRepeatedLines', () => {
  it('drops lines repeated on most pages and bare page numbers', () => {
    const pages = [
      ['Apunte UNNE', 'Texto uno', '1'],
      ['Apunte UNNE', 'Texto dos', 'Página 2 de 3'],
      ['Apunte UNNE', 'Texto tres', '3'],
    ]
    expect(stripRepeatedLines(pages)).toBe('Texto uno\nTexto dos\nTexto tres')
  })

  it('keeps a repeated header when there are fewer than 3 pages, but still drops page numbers', () => {
    const pages = [
      ['Apunte UNNE', 'Texto uno', '1'],
      ['Apunte UNNE', 'Texto dos', '2'],
    ]
    expect(stripRepeatedLines(pages)).toBe('Apunte UNNE\nTexto uno\nApunte UNNE\nTexto dos')
  })
})

describe('extractPdfText', () => {
  it('extracts text from a real PDF', async () => {
    const text = await extractPdfText(await makePdf([['Hola mundo']]))
    expect(text).toContain('Hola mundo')
  })

  it('returns an empty string for a PDF with no text', async () => {
    expect(await extractPdfText(await makePdf([[]]))).toBe('')
  })

  it('removes a header repeated on every page of a real PDF', async () => {
    const pages = [1, 2, 3].map((n) => ['Encabezado fijo', `Contenido ${n}`])
    const text = await extractPdfText(await makePdf(pages))
    expect(text).not.toContain('Encabezado fijo')
    expect(text).toContain('Contenido 2')
  })
})
