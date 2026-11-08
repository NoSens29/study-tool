import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { freshRepo } from '../test/renderApp'
import { AppProvider } from './AppContext'

afterEach(() => {
  delete (navigator as unknown as Record<string, unknown>).storage
})

describe('AppProvider', () => {
  it('asks the browser to keep the stored progress instead of evicting it', async () => {
    const persist = vi.fn().mockResolvedValue(true)
    Object.defineProperty(navigator, 'storage', { configurable: true, value: { persist } })
    render(
      <AppProvider repo={freshRepo()}>
        <p>listo</p>
      </AppProvider>,
    )
    await screen.findByText('listo')
    expect(persist).toHaveBeenCalledTimes(1)
  })

  it('still works in browsers without the storage API', async () => {
    render(
      <AppProvider repo={freshRepo()}>
        <p>listo</p>
      </AppProvider>,
    )
    expect(await screen.findByText('listo')).toBeInTheDocument()
  })
})
