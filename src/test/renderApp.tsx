// Test helpers for UI tests (not shipped in the app).
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createRepo, type Repo } from '../storage/repo'
import { AppProvider, useApp } from '../ui/AppContext'

export const freshRepo = (): Repo => createRepo('local', 'db-' + crypto.randomUUID())

/** Prints the current screen as JSON so tests can assert navigation without real screens. */
export function ScreenProbe() {
  const { screen } = useApp()
  return <output data-testid="screen">{JSON.stringify(screen)}</output>
}

export function renderWithApp(ui: ReactElement, repo: Repo = freshRepo()) {
  render(
    <AppProvider repo={repo}>
      {ui}
      <ScreenProbe />
    </AppProvider>,
  )
  return repo
}
