import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { SessionRecord } from '../domain/types'
import { addDays, localDate } from '../progress/dates'
import { freshRepo, renderWithApp } from '../test/renderApp'
import App from '../App'
import { Home } from './Home'

const session = (date: string): SessionRecord => ({
  id: 's' + date,
  userId: 'local',
  date,
  startedAt: date + 'T10:00:00.000Z',
  endedAt: date + 'T10:20:00.000Z',
  tool: 'speed',
  documentId: 'd1',
  startWpm: 200,
  endWpm: 250,
  blocksCompleted: 1,
  maxCombo: 0,
  reachedEnd: false,
  countsForStreak: true,
  memory: 'good',
})

describe('Home', () => {
  it('shows an "off" streak, default stats and the three tools on a fresh install', async () => {
    render(<App repo={freshRepo()} />)
    const streak = await screen.findByRole('button', { name: 'Racha: 0 días' })
    expect(streak).toHaveAttribute('data-level', 'off')
    expect(streak).toHaveClass('off')
    expect(screen.getByText('200 ppm')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
    for (const name of [/Lector rápido/, /Lectura guiada/, /Leer más rápido/, /Sobre el TDA/]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
  })

  it('shows a live streak with its level', async () => {
    const repo = freshRepo()
    const today = localDate(new Date())
    for (const d of [today, addDays(today, -1), addDays(today, -2)]) await repo.addSession(session(d))
    renderWithApp(<Home />, repo)
    const streak = await screen.findByRole('button', { name: 'Racha: 3 días' })
    expect(streak).toHaveAttribute('data-level', 'simple')
    expect(streak).not.toHaveClass('off')
    expect(screen.getByText('100%')).toBeInTheDocument()
  })

  it('shows streak 0 when the last study day was before yesterday', async () => {
    const repo = freshRepo()
    await repo.addSession(session(addDays(localDate(new Date()), -3)))
    renderWithApp(<Home />, repo)
    expect(await screen.findByRole('button', { name: 'Racha: 0 días' })).toBeInTheDocument()
  })

  it('has a card with articles on reading faster', async () => {
    renderWithApp(<Home />)
    await userEvent.click(await screen.findByRole('button', { name: /Leer más rápido/ }))
    expect(screen.getByTestId('screen')).toHaveTextContent('{"name":"articles","topic":"speed"}')
  })

  it('opens the loader for the chosen tool', async () => {
    renderWithApp(<Home />)
    await userEvent.click(await screen.findByRole('button', { name: /Lectura guiada/ }))
    expect(screen.getByTestId('screen')).toHaveTextContent('{"name":"load","tool":"guided"}')
  })

  it('opens the calendar from the streak and the settings from the gear', async () => {
    renderWithApp(<Home />)
    await userEvent.click(await screen.findByRole('button', { name: /Racha/ }))
    expect(screen.getByTestId('screen')).toHaveTextContent('{"name":"calendar"}')
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    expect(screen.getByTestId('screen')).toHaveTextContent('{"name":"settings"}')
  })

  it('goes from the home card to the loader screen of the app', async () => {
    render(<App repo={freshRepo()} />)
    await userEvent.click(await screen.findByRole('button', { name: /Lector rápido/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Lector rápido' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Abrir archivo/)).toBeInTheDocument()
  })

  it('shows the voice speed next to the other scores', async () => {
    const repo = freshRepo()
    await repo.saveStats({ ...(await repo.getStats()), currentVoiceRate: 1.3, bestVoiceRate: 1.5 })
    renderWithApp(<Home />, repo)
    expect(await screen.findByText('221 ppm')).toBeInTheDocument()
  })

  it('draws a GitHub-style heatmap of the last weeks with darker cells for busier days', async () => {
    const repo = freshRepo()
    const today = localDate(new Date())
    await repo.addSession(session(today))
    await repo.addSession({ ...session(today), id: 'b' })
    await repo.addSession({ ...session(today), id: 'c' })
    await repo.addSession(session(addDays(today, -2)))
    renderWithApp(<Home />, repo)
    const grid = await screen.findByRole('grid', { name: 'Actividad de las últimas semanas' })
    expect(within(grid).getByLabelText(`${today}: 3 sesiones`)).toHaveAttribute('data-level', '3')
    expect(within(grid).getByLabelText(`${addDays(today, -2)}: 1 sesión`)).toHaveAttribute('data-level', '1')
    expect(within(grid).getByLabelText(`${addDays(today, -1)}: sin sesiones`)).toHaveAttribute('data-level', '0')
    expect(within(grid).queryByLabelText(new RegExp(addDays(today, 1)))).toBeNull()
  })

  it('opens the full calendar from the heatmap', async () => {
    renderWithApp(<Home />)
    await userEvent.click(await screen.findByRole('button', { name: 'Ver calendario completo' }))
    expect(screen.getByTestId('screen')).toHaveTextContent('{"name":"calendar"}')
  })
})
