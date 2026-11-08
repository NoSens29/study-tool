import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LevelHelper } from './LevelHelper'

const list = () => screen.getByRole('list', { name: 'Niveles' })

describe('LevelHelper', () => {
  it('at 12 days lists the public levels, marks Plata as current, hides one secret and counts to Oro', () => {
    render(<LevelHelper streak={12} best={12} />)
    for (const name of ['Sin racha', 'Simple', 'Cobre', 'Plata', 'Oro']) {
      expect(within(list()).getByText(name)).toBeInTheDocument()
    }
    expect(within(list()).getByText('15 días')).toBeInTheDocument()
    expect(within(list()).getAllByText('🔒 ???')).toHaveLength(1)
    expect(within(list()).getByText('Plata').closest('li')).toHaveAttribute('aria-current', 'true')
    expect(screen.getByText('Faltan 3 días para Oro')).toBeInTheDocument()
  })

  it('uses the singular for one day', () => {
    render(<LevelHelper streak={0} best={0} />)
    expect(screen.getByText('Falta 1 día para Simple')).toBeInTheDocument()
  })

  it('does not name secret levels before they are reached', () => {
    render(<LevelHelper streak={18} best={18} />)
    expect(screen.queryByText('Platino')).not.toBeInTheDocument()
    expect(screen.getByText('Faltan 2 días para un nivel secreto')).toBeInTheDocument()
  })

  it('keeps secret levels revealed once discovered, even after the streak resets', () => {
    render(<LevelHelper streak={3} best={27} />)
    expect(within(list()).getByText('Platino')).toBeInTheDocument()
    expect(within(list()).getByText('Esmeralda')).toBeInTheDocument()
    expect(within(list()).getAllByText('🔒 ???')).toHaveLength(1)
    expect(screen.getByText('Faltan 2 días para Cobre')).toBeInTheDocument()
  })
})
