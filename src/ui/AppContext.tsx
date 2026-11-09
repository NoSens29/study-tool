import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Settings, Tool } from '../domain/types'
import { localDate } from '../progress/dates'
import { summarize, type ProgressSummary } from '../session/summary'
import { createRepo, type Repo } from '../storage/repo'
import { t } from './strings'

export type Screen =
  | { name: 'home' }
  | { name: 'load'; tool: Tool }
  | { name: 'speed'; docId: string }
  | { name: 'guided'; docId: string }
  | { name: 'calendar' }
  | { name: 'articles'; topic?: 'adhd' | 'speed' }
  | { name: 'settings' }

export interface AppState {
  repo: Repo
  summary: ProgressSummary
  settings: Settings
  screen: Screen
  go(screen: Screen): void
  /** Re-reads stats, settings and sessions. Call after anything that changes progress. */
  refresh(): Promise<void>
}

const Ctx = createContext<AppState | null>(null)

export function useApp(): AppState {
  const app = useContext(Ctx)
  if (!app) throw new Error('useApp must be used inside <AppProvider>')
  return app
}

export function AppProvider({
  repo: given,
  initialScreen = { name: 'home' },
  children,
}: {
  repo?: Repo
  initialScreen?: Screen
  children: ReactNode
}) {
  const repo = useMemo(() => given ?? createRepo(), [given])
  const [data, setData] = useState<{ summary: ProgressSummary; settings: Settings } | null>(null)
  const [screen, go] = useState<Screen>(initialScreen)

  const refresh = useCallback(async () => {
    const [stats, settings, sessions] = await Promise.all([repo.getStats(), repo.getSettings(), repo.listSessions()])
    setData({ summary: summarize(stats, sessions, localDate(new Date())), settings })
  }, [repo])

  // Ask the browser not to evict the stored progress (Safari clears idle sites after ~7 days).
  useEffect(() => {
    try {
      void Promise.resolve(navigator.storage?.persist?.()).catch(() => {})
    } catch {
      /* storage API unavailable: nothing to do */
    }
  }, [])

  useEffect(() => {
    void refresh()
    // Returning after midnight (or a long time away) must not show a stale streak.
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

  // 'auto' leaves the attribute off so the system preference (prefers-color-scheme) decides.
  const theme = data?.settings.theme
  useEffect(() => {
    if (!theme || theme === 'auto') document.documentElement.removeAttribute('data-theme')
    else document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  if (!data) return <p className="loading">{t.loading}</p>
  return <Ctx.Provider value={{ repo, ...data, screen, go, refresh }}>{children}</Ctx.Provider>
}
