import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_STATS, type SessionRecord } from '../domain/types'
import { freshRepo, renderWithApp } from '../test/renderApp'
import { Calendar } from './Calendar'

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 15, 12) }))
afterEach(() => vi.useRealTimers())

const session = (date: string): SessionRecord => ({
  id: 's' + date, userId: 'local', date, startedAt: date + 'T10:00:00.000Z', endedAt: date + 'T10:20:00.000Z',
  tool: 'speed', documentId: 'd1', startWpm: 200, endWpm: 250, blocksCompleted: 1, maxCombo: 0,
  reachedEnd: false, countsForStreak: true, memory: 'good',
})

async function setup(withRecords = true) {
  const repo = freshRepo()
  for (const d of ['2026-10-30', '2026-11-13', '2026-11-14', '2026-11-15']) await repo.addSession(session(d))
  if (withRecords) await repo.saveStats({ ...DEFAULT_STATS('local'), maxStreak: 7, maxCombo: 4, bestWpm: 300 })
  renderWithApp(<Calendar />, repo)
  await screen.findByRole('grid')
  return repo
}
const cell = (name: RegExp) => screen.getByRole('gridcell', { name })

describe('Calendar', () => {
  it('shows the current month with studied days and today marked', async () => {
    await setup()
    expect(screen.getByRole('heading', { level: 2, name: 'noviembre de 2026' })).toBeInTheDocument()
    expect(cell(/^13 de noviembre de 2026, estudiaste$/)).toBeInTheDocument()
    expect(cell(/^15 de noviembre de 2026, hoy, estudiaste$/)).toBeInTheDocument()
    expect(cell(/^12 de noviembre de 2026$/)).toBeInTheDocument()
  })

  it('starts weeks on Monday', async () => {
    await setup()
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['L', 'M', 'X', 'J', 'V', 'S', 'D'])
  })

  it('navigates to earlier months but not into the future', async () => {
    await setup()
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    expect(screen.getByRole('heading', { level: 2, name: 'octubre de 2026' })).toBeInTheDocument()
    expect(cell(/^30 de octubre de 2026, estudiaste$/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeEnabled()
  })

  it('shows the level and streak in the header, and the level helper on demand', async () => {
    await setup()
    expect(screen.getByText('Simple · 3 días')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Niveles' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ver niveles' }))
    expect(screen.getByRole('list', { name: 'Niveles' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ver niveles' }))
    expect(screen.queryByRole('list', { name: 'Niveles' })).not.toBeInTheDocument()
  })

  it('shows personal records', async () => {
    await setup()
    expect(screen.getByText('7 días')).toBeInTheDocument()
    expect(screen.getByText('×4')).toBeInTheDocument()
    expect(screen.getByText('300 ppm')).toBeInTheDocument()
  })

  it('shows dashes for records that do not exist yet', async () => {
    renderWithApp(<Calendar />)
    await screen.findByRole('grid')
    expect(screen.getAllByText('—')).toHaveLength(3)
  })

  it('goes back home', async () => {
    await setup()
    await userEvent.click(screen.getByRole('button', { name: /Volver/ }))
    expect(screen.getByTestId('screen')).toHaveTextContent('{"name":"home"}')
  })
})
