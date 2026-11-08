import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_STATS } from '../domain/types'
import { freshRepo, renderWithApp } from '../test/renderApp'
import { SpeedReader } from './SpeedReader'

const TEXT = 'Uno dos tres. Cuatro cinco seis. Siete ocho nueve.'

// IndexedDB's fake relies on setImmediate/setTimeout, so only the clock and intervals are faked.
beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] }))
afterEach(() => vi.useRealTimers())

const advance = (ms: number) =>
  act(async () => {
    vi.advanceTimersByTime(ms)
  })
const user = () => userEvent.setup({ delay: null })
const probe = () => screen.getByTestId('screen')

async function setup(position = 0) {
  const repo = freshRepo()
  await repo.saveStats({ ...DEFAULT_STATS('local'), currentSpeedWpm: 250 })
  await repo.saveDocument({
    id: 'd1', userId: 'local', name: 'apunte.txt', kind: 'txt', text: TEXT, emphasized: [],
    position, addedAt: '2026-01-01T00:00:00.000Z', lastOpenedAt: '2026-01-01T00:00:00.000Z',
  })
  renderWithApp(<SpeedReader docId="d1" />, repo, { name: 'speed', docId: 'd1' })
  await screen.findByText('250 ppm')
  return repo
}

describe('SpeedReader', () => {
  it('starts paused at the stored speed on the first word', async () => {
    await setup()
    expect(screen.getByText('250 ppm')).toBeInTheDocument()
    expect(screen.getByText('Uno')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
  })

  it('resumes from the saved position', async () => {
    await setup(4)
    expect(screen.getByText('cinco')).toBeInTheDocument()
  })

  it('changes speed with the + and − buttons and shows it live', async () => {
    await setup()
    await user().click(screen.getByRole('button', { name: '+ Velocidad' }))
    expect(screen.getByText('275 ppm')).toBeInTheDocument()
    await user().click(screen.getByRole('button', { name: '− Velocidad' }))
    await user().click(screen.getByRole('button', { name: '− Velocidad' }))
    expect(screen.getByText('225 ppm')).toBeInTheDocument()
  })

  it('shows the next word after 60000/wpm ms while playing, and stops when paused', async () => {
    await setup()
    await user().click(screen.getByRole('button', { name: 'Reproducir' }))
    await advance(250)
    expect(screen.getByText('dos')).toBeInTheDocument()
    await user().click(screen.getByRole('button', { name: 'Pausar' }))
    await advance(5000)
    expect(screen.getByText('dos')).toBeInTheDocument()
  })

  it('"Repetir frase" pauses, goes back to the start of the sentence and lowers the speed', async () => {
    await setup()
    await user().click(screen.getByRole('button', { name: 'Reproducir' }))
    await advance(1250)
    expect(screen.getByText('cinco')).toBeInTheDocument()
    await user().click(screen.getByRole('button', { name: '↺ Repetir frase' }))
    expect(screen.getByText('Cuatro')).toBeInTheDocument()
    expect(screen.getByText('225 ppm')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
  })

  it('offers break or combo when the 20 minute block ends', async () => {
    await setup()
    expect(screen.getByText('20:00')).toBeInTheDocument()
    await advance(20 * 60 * 1000)
    expect(await screen.findByRole('button', { name: /Tomar descanso/ })).toBeInTheDocument()
    await user().click(screen.getByRole('button', { name: /Saltar/ }))
    expect(screen.getByText(/COMBO ×2/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Tomar descanso/ })).not.toBeInTheDocument()
  })

  it('pauses the reading during a break', async () => {
    await setup()
    await user().click(screen.getByRole('button', { name: 'Reproducir' }))
    await advance(20 * 60 * 1000 + 1000)
    expect(await screen.findByRole('button', { name: /Tomar descanso/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()
  })

  it('asks how much you remember on Finish, saves the session, and returns home', async () => {
    const repo = await setup()
    await user().click(screen.getByRole('button', { name: '+ Velocidad' }))
    await user().click(screen.getByRole('button', { name: 'Terminar' }))
    await user().click(await screen.findByRole('button', { name: 'Bien' }))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"home"'))
    const [session] = await repo.listSessions()
    expect(session).toMatchObject({ tool: 'speed', documentId: 'd1', memory: 'good', startWpm: 250, endWpm: 275, reachedEnd: false })
    expect((await repo.getStats()).currentSpeedWpm).toBe(275)
  })

  it('saves where you stopped when finishing', async () => {
    const repo = await setup()
    await user().click(screen.getByRole('button', { name: 'Reproducir' }))
    await advance(250)
    await user().click(screen.getByRole('button', { name: 'Terminar' }))
    await user().click(await screen.findByRole('button', { name: 'Regular' }))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"home"'))
    expect((await repo.getDocument('d1'))!.position).toBe(1)
  })

  it('"Seguir leyendo" closes the question without saving anything', async () => {
    const repo = await setup()
    await user().click(screen.getByRole('button', { name: 'Terminar' }))
    await user().click(await screen.findByRole('button', { name: 'Seguir leyendo' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await repo.listSessions()).toEqual([])
  })

  it('asks the question by itself when the text ends, and counts that as finishing', async () => {
    const repo = await setup()
    await user().click(screen.getByRole('button', { name: 'Reproducir' }))
    await advance(60_000)
    expect(await screen.findByRole('dialog', { name: '¿Cuánto recordás?' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Seguir leyendo' })).not.toBeInTheDocument()
    await user().click(screen.getByRole('button', { name: 'Mal' }))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"home"'))
    const [session] = await repo.listSessions()
    expect(session).toMatchObject({ reachedEnd: true, countsForStreak: true, memory: 'bad' })
    expect((await repo.getDocument('d1'))!.position).toBe(0)
  })

  it('says so when the text no longer exists', async () => {
    renderWithApp(<SpeedReader docId="nope" />)
    expect(await screen.findByText('No encontré ese texto.')).toBeInTheDocument()
  })
})

describe('SpeedReader leaving and interruptions', () => {
  it('pauses by itself when the page is hidden (locked phone, other tab)', async () => {
    await setup()
    await user().click(screen.getByRole('button', { name: 'Reproducir' }))
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    delete (document as unknown as Record<string, unknown>).visibilityState
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
  })

  it('"Volver" after a completed block still asks the question and saves the session', async () => {
    const repo = await setup()
    await advance(20 * 60 * 1000)
    await user().click(await screen.findByRole('button', { name: /Volver/ }))
    await user().click(await screen.findByRole('button', { name: 'Bien' }))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"home"'))
    const [session] = await repo.listSessions()
    expect(session).toMatchObject({ blocksCompleted: 1, countsForStreak: true, memory: 'good', tool: 'speed' })
  })

  it('"Volver" before any block goes straight home and saves nothing', async () => {
    const repo = await setup()
    await user().click(screen.getByRole('button', { name: /Volver/ }))
    await waitFor(() => expect(probe()).toHaveTextContent('"name":"home"'))
    expect(await repo.listSessions()).toEqual([])
  })
})
