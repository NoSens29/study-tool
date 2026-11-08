import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithApp } from '../test/renderApp'
import { EndSession } from './EndSession'

const data = {
  tool: 'speed' as const,
  documentId: 'd1',
  startedAt: new Date(2026, 10, 7, 10, 0),
  startWpm: 200,
  endWpm: 275,
  blocksCompleted: 1,
  maxCombo: 2,
  reachedEnd: false,
}

describe('EndSession', () => {
  it.each([
    ['Bien', 'good'],
    ['Regular', 'regular'],
    ['Mal', 'bad'],
  ])('"%s" saves the session with memory "%s" and finishes', async (label, memory) => {
    const onDone = vi.fn()
    const repo = renderWithApp(<EndSession data={data} onDone={onDone} />)
    expect(await screen.findByRole('dialog', { name: '¿Cuánto recordás?' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: label }))
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1))
    const [saved] = await repo.listSessions()
    expect(saved).toMatchObject({ memory, tool: 'speed', documentId: 'd1', startWpm: 200, endWpm: 275, maxCombo: 2, countsForStreak: true })
  })

  it('saves only once even if tapped twice', async () => {
    const onDone = vi.fn()
    const repo = renderWithApp(<EndSession data={data} onDone={onDone} />)
    const good = await screen.findByRole('button', { name: 'Bien' })
    await userEvent.dblClick(good)
    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(await repo.listSessions()).toHaveLength(1)
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('offers to keep reading only when it can be cancelled', async () => {
    const onCancel = vi.fn()
    const { unmount } = (() => {
      renderWithApp(<EndSession data={data} onDone={vi.fn()} onCancel={onCancel} />)
      return { unmount: () => {} }
    })()
    await userEvent.click(await screen.findByRole('button', { name: 'Seguir leyendo' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('has no cancel button without onCancel', async () => {
    renderWithApp(<EndSession data={data} onDone={vi.fn()} />)
    await screen.findByRole('dialog')
    expect(screen.queryByRole('button', { name: 'Seguir leyendo' })).not.toBeInTheDocument()
  })
})
