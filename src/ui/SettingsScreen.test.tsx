import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_STATS, type SessionRecord } from '../domain/types'
import { localDate } from '../progress/dates'
import { exportProgress, parseSnapshot } from '../storage/exportImport'
import { freshRepo, renderWithApp } from '../test/renderApp'
import { SettingsScreen } from './SettingsScreen'

afterEach(() => vi.restoreAllMocks())

const session = (id: string): SessionRecord => ({
  id, userId: 'local', date: '2026-11-07', startedAt: '2026-11-07T10:00:00.000Z', endedAt: '2026-11-07T10:20:00.000Z',
  tool: 'speed', documentId: 'd1', startWpm: 200, endWpm: 250, blocksCompleted: 1, maxCombo: 0,
  reachedEnd: false, countsForStreak: true, memory: 'good',
})

async function backupFile(): Promise<File> {
  const source = freshRepo()
  await source.saveStats({ ...DEFAULT_STATS('local'), maxStreak: 9, bestWpm: 400 })
  await source.addSession(session('from-backup'))
  return new File([JSON.stringify(await exportProgress(source, new Date()))], 'respaldo.json')
}
const readBlob = (b: Blob) =>
  new Promise<string>((resolve) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.readAsText(b)
  })

describe('SettingsScreen theme', () => {
  afterEach(() => document.documentElement.removeAttribute('data-theme'))

  it('offers auto, light and dark; picking one applies it now and saves it', async () => {
    const repo = renderWithApp(<SettingsScreen />)
    const group = await screen.findByRole('radiogroup', { name: 'Tema' })
    expect(within(group).getByRole('radio', { name: 'Automático' })).toBeChecked()
    expect(document.documentElement).not.toHaveAttribute('data-theme')

    await userEvent.click(within(group).getByRole('radio', { name: 'Oscuro' }))
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'dark'))
    expect((await repo.getSettings()).theme).toBe('dark')

    await userEvent.click(within(group).getByRole('radio', { name: 'Claro' }))
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'light'))

    await userEvent.click(within(group).getByRole('radio', { name: 'Automático' }))
    await waitFor(() => expect(document.documentElement).not.toHaveAttribute('data-theme'))
  })

  it('applies the saved theme on startup', async () => {
    const repo = freshRepo()
    await repo.saveSettings({ ...(await repo.getSettings()), theme: 'dark' })
    renderWithApp(<SettingsScreen />, repo)
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'dark'))
  })
})

describe('SettingsScreen pomodoro', () => {
  it('shows the current minutes and saves valid changes only', async () => {
    const repo = renderWithApp(<SettingsScreen />)
    const study = await screen.findByLabelText(/Minutos de estudio/)
    expect(study).toHaveValue(20)
    expect(screen.getByLabelText(/Minutos de descanso/)).toHaveValue(5)

    fireEvent.change(study, { target: { value: '90' } }) // above the 60 minute limit
    fireEvent.change(study, { target: { value: '30' } })
    await waitFor(async () => expect((await repo.getSettings()).studyMinutes).toBe(30))

    fireEvent.change(screen.getByLabelText(/Minutos de descanso/), { target: { value: '10' } })
    await waitFor(async () => expect((await repo.getSettings()).breakMinutes).toBe(10))
  })
})

describe('SettingsScreen export', () => {
  it('downloads a dated, valid progress file', async () => {
    const blobs: Blob[] = []
    URL.createObjectURL = vi.fn((b: Blob) => (blobs.push(b), 'blob:test'))
    URL.revokeObjectURL = vi.fn()
    const names: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download)
    })

    const repo = renderWithApp(<SettingsScreen />)
    await repo.addSession(session('s1'))
    await userEvent.click(await screen.findByRole('button', { name: 'Exportar progreso' }))

    await waitFor(() => expect(names).toEqual([`progreso-adhd-study-${localDate(new Date())}.json`]))
    const snapshot = parseSnapshot(await readBlob(blobs[0]))
    expect(snapshot.sessions.map((s) => s.id)).toEqual(['s1'])
  })
})

describe('SettingsScreen import', () => {
  it('asks before replacing, then replaces the progress', async () => {
    const repo = renderWithApp(<SettingsScreen />)
    await userEvent.upload(await screen.findByLabelText('Importar progreso'), await backupFile())
    expect(await screen.findByRole('dialog')).toHaveTextContent('Esto reemplaza tu progreso actual. ¿Seguir?')
    expect(await repo.listSessions()).toEqual([])

    await userEvent.click(screen.getByRole('button', { name: 'Reemplazar' }))
    expect(await screen.findByText('Progreso importado.')).toBeInTheDocument()
    expect((await repo.listSessions()).map((s) => s.id)).toEqual(['from-backup'])
    expect(await repo.getStats()).toMatchObject({ maxStreak: 9, bestWpm: 400 })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('"Cancelar" leaves the progress untouched', async () => {
    const repo = renderWithApp(<SettingsScreen />)
    await repo.addSession(session('mine'))
    await userEvent.upload(await screen.findByLabelText('Importar progreso'), await backupFile())
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect((await repo.listSessions()).map((s) => s.id)).toEqual(['mine'])
  })

  it('shows an inline error for an invalid file, without asking and without changing anything', async () => {
    const repo = renderWithApp(<SettingsScreen />)
    await repo.addSession(session('mine'))
    await userEvent.upload(await screen.findByLabelText('Importar progreso'), new File(['garbage'], 'x.json'), {
      applyAccept: false,
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('Este archivo no es un respaldo válido de la app.')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect((await repo.listSessions()).map((s) => s.id)).toEqual(['mine'])
  })
})

describe('SettingsScreen export on phones', () => {
  it('uses the share sheet (files) on touch devices that support it', async () => {
    const shared: File[] = []
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 })
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: vi.fn(async (data: ShareData) => void shared.push(...(data.files ?? []))),
    })
    try {
      renderWithApp(<SettingsScreen />)
      await userEvent.click(await screen.findByRole('button', { name: 'Exportar progreso' }))
      await waitFor(() => expect(shared).toHaveLength(1))
      expect(shared[0].name).toBe(`progreso-adhd-study-${localDate(new Date())}.json`)
      expect(parseSnapshot(await readBlob(shared[0])).app).toBe('adhd-study')
    } finally {
      for (const k of ['maxTouchPoints', 'canShare', 'share']) delete (navigator as unknown as Record<string, unknown>)[k]
    }
  })
})
