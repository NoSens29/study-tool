import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { DocumentRecord } from '../domain/types'
import { freshRepo, renderWithApp } from '../test/renderApp'
import { LoadText } from './LoadText'

const probe = () => screen.getByTestId('screen')

describe('LoadText', () => {
  it('shows an inline message and does not navigate for an empty txt file', async () => {
    const repo = renderLoader('speed')
    await userEvent.upload(await screen.findByLabelText(/Abrir archivo/), new File(['  \n'], 'vacio.txt'))
    expect(await screen.findByRole('alert')).toHaveTextContent('El archivo está vacío.')
    expect(await repo.listDocuments()).toEqual([])
    expect(probe()).toHaveTextContent('"name":"home"')
  })

  it('rejects unsupported files', async () => {
    renderLoader('speed')
    await userEvent.upload(await screen.findByLabelText(/Abrir archivo/), new File(['x'], 'a.docx'), {
      applyAccept: false,
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('Por ahora solo se pueden abrir archivos PDF, TXT o MD.')
  })

  it('saves a cleaned markdown document and opens the speed reader', async () => {
    const repo = renderLoader('speed')
    await userEvent.upload(await screen.findByLabelText(/Abrir archivo/), new File(['# Título\n\nUn **riesgo**.'], 'apunte.md'))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"speed"'))
    const [doc] = await repo.listDocuments()
    expect(probe()).toHaveTextContent(`"docId":"${doc.id}"`)
    expect(doc).toMatchObject({ name: 'apunte.md', kind: 'md', position: 0, userId: 'local' })
    expect(doc.text).not.toContain('#')
    expect(doc.emphasized).toContain('riesgo')
  })

  it('opens guided reading when launched from that tool', async () => {
    renderLoader('guided')
    await userEvent.upload(await screen.findByLabelText(/Abrir archivo/), new File(['Hola mundo'], 'a.txt'))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"guided"'))
  })

  it('loads pasted text, and the button stays disabled while the box is empty', async () => {
    const repo = renderLoader('speed')
    const button = await screen.findByRole('button', { name: 'Usar este texto' })
    expect(button).toBeDisabled()
    await userEvent.type(screen.getByLabelText('O pegá tu texto acá'), 'Texto de prueba.')
    await userEvent.click(button)
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"speed"'))
    expect((await repo.listDocuments())[0]).toMatchObject({ kind: 'paste', text: 'Texto de prueba.' })
  })

  it('lists recent documents and reopens one with its position', async () => {
    const repo = freshRepo()
    const old: DocumentRecord = {
      id: 'd1',
      userId: 'local',
      name: 'riesgos.md',
      kind: 'md',
      text: 'uno dos tres cuatro',
      emphasized: [],
      position: 2,
      addedAt: '2026-01-01T00:00:00.000Z',
      lastOpenedAt: '2026-01-01T00:00:00.000Z',
    }
    await repo.saveDocument(old)
    renderLoader('speed', repo)
    const item = await screen.findByRole('button', { name: /^riesgos\.md/ })
    expect(item).toHaveTextContent('50%')
    await userEvent.click(item)
    await waitFor(() => expect(probe()).toHaveTextContent('{"name":"speed","docId":"d1"}'))
    expect((await repo.getDocument('d1'))!.lastOpenedAt > old.lastOpenedAt).toBe(true)
  })
})

function renderLoader(tool: 'speed' | 'guided', repo = freshRepo()) {
  return renderWithApp(<LoadText tool={tool} />, repo)
}

describe('LoadText duplicates and removal', () => {
  const saved = (over: Partial<DocumentRecord> = {}): DocumentRecord => ({
    id: 'd1', userId: 'local', name: 'a.txt', kind: 'txt', text: 'Hola mundo', emphasized: [], position: 1,
    addedAt: '2026-01-01T00:00:00.000Z', lastOpenedAt: '2026-01-01T00:00:00.000Z', ...over,
  })

  it('reopens the saved document (and its position) when the same file is picked again', async () => {
    const repo = freshRepo()
    await repo.saveDocument(saved())
    renderLoader('speed', repo)
    await userEvent.upload(await screen.findByLabelText(/Abrir archivo/), new File(['Hola mundo'], 'a.txt'))
    await waitFor(() => expect(probe()).toHaveTextContent('"docId":"d1"'))
    expect(await repo.listDocuments()).toHaveLength(1)
    expect((await repo.getDocument('d1'))!.position).toBe(1)
  })

  it('does not pile up copies of the same pasted text', async () => {
    const repo = freshRepo()
    await repo.saveDocument(saved({ name: 'Texto pegado', kind: 'paste', text: 'Texto de prueba.' }))
    renderLoader('speed', repo)
    await userEvent.type(await screen.findByLabelText('O pegá tu texto acá'), 'Texto de prueba.')
    await userEvent.click(screen.getByRole('button', { name: 'Usar este texto' }))
    await waitFor(() => expect(probe()).toHaveTextContent('"docId":"d1"'))
    expect(await repo.listDocuments()).toHaveLength(1)
  })

  it('removes a document from the list and from storage', async () => {
    const repo = freshRepo()
    await repo.saveDocument(saved())
    renderLoader('speed', repo)
    await userEvent.click(await screen.findByRole('button', { name: 'Quitar a.txt' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: /a\.txt/ })).not.toBeInTheDocument())
    expect(await repo.listDocuments()).toEqual([])
  })
})
