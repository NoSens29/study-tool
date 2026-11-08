import { describe, expect, it } from 'vitest'
import { loadFile, loadPaste, NoTextError, UnsupportedFileError } from './loadFile'

const file = (name: string, content: string) => new File([content], name)

describe('loadFile', () => {
  it('cleans markdown files', async () => {
    const r = await loadFile(file('apunte.md', '# Título\n\nUn **riesgo**.'))
    expect(r).toMatchObject({ name: 'apunte.md', kind: 'md' })
    expect(r.text).not.toContain('#')
    expect(r.emphasized).toContain('riesgo')
  })

  it('passes txt through', async () => {
    const r = await loadFile(file('a.txt', 'Hola mundo'))
    expect(r).toMatchObject({ kind: 'txt', text: 'Hola mundo', emphasized: [] })
  })

  it('accepts an uppercase extension', async () => {
    expect((await loadFile(file('A.TXT', 'hola'))).kind).toBe('txt')
  })

  it('rejects an empty txt with a Spanish message', async () => {
    const err = await loadFile(file('a.txt', '  \n ')).catch((e) => e)
    expect(err).toBeInstanceOf(NoTextError)
    expect(err.message).toBe('El archivo está vacío.')
  })

  it('rejects unsupported extensions', async () => {
    const err = await loadFile(file('a.docx', 'x')).catch((e) => e)
    expect(err).toBeInstanceOf(UnsupportedFileError)
    expect(err.message).toBe('Por ahora solo se pueden abrir archivos PDF, TXT o MD.')
  })
})

describe('loadPaste', () => {
  it('rejects whitespace-only text', () => {
    expect(() => loadPaste('   ')).toThrow(NoTextError)
  })

  it('returns a paste document', () => {
    expect(loadPaste('Hola mundo')).toMatchObject({ kind: 'paste', text: 'Hola mundo' })
  })
})
