import type { DocKind } from '../domain/types'
import { cleanMarkdown } from './markdown'
import { extractPdfText } from './pdf'

export class NoTextError extends Error {}
export class UnsupportedFileError extends Error {}

export interface LoadedText {
  name: string
  kind: DocKind
  text: string
  emphasized: string[]
}

const EMPTY_FILE = 'El archivo está vacío.'
const EMPTY_PDF =
  'Este PDF no tiene texto (parece escaneado). El soporte para fotos llega más adelante.'
const UNSUPPORTED = 'Por ahora solo se pueden abrir archivos PDF, TXT o MD.'

export function readFile<T extends string | ArrayBuffer>(file: Blob, mode: 'text' | 'buffer'): Promise<T> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as T)
    reader.onerror = () => reject(reader.error)
    if (mode === 'text') reader.readAsText(file)
    else reader.readAsArrayBuffer(file)
  })
}

function plain(raw: string): string {
  return raw.replace(/\r\n?/g, '\n').trim()
}

export async function loadFile(file: File): Promise<LoadedText> {
  const ext = file.name.toLowerCase().match(/\.([^.]+)$/)?.[1]
  if (ext === 'pdf') {
    const text = (await extractPdfText(await readFile<ArrayBuffer>(file, 'buffer'))).trim()
    if (!text) throw new NoTextError(EMPTY_PDF)
    return { name: file.name, kind: 'pdf', text, emphasized: [] }
  }
  if (ext === 'txt') {
    const text = plain(await readFile<string>(file, 'text'))
    if (!text) throw new NoTextError(EMPTY_FILE)
    return { name: file.name, kind: 'txt', text, emphasized: [] }
  }
  if (ext === 'md') {
    const { text, emphasized } = cleanMarkdown(await readFile<string>(file, 'text'))
    if (!text) throw new NoTextError(EMPTY_FILE)
    return { name: file.name, kind: 'md', text, emphasized }
  }
  throw new UnsupportedFileError(UNSUPPORTED)
}

/** Pasted text often comes from Obsidian, so it goes through the markdown cleaner too. */
export function loadPaste(raw: string): LoadedText {
  const { text, emphasized } = cleanMarkdown(raw)
  if (!text) throw new NoTextError(EMPTY_FILE)
  return { name: 'Texto pegado', kind: 'paste', text, emphasized }
}
