import type { Repo } from './storage/repo'
import { AppProvider, useApp } from './ui/AppContext'
import { GuidedReader } from './ui/GuidedReader'
import { Home } from './ui/Home'
import { LoadText } from './ui/LoadText'
import { SpeedReader } from './ui/SpeedReader'
import { t } from './ui/strings'

function Router() {
  const { screen, go } = useApp()
  switch (screen.name) {
    case 'home':
      return <Home />
    case 'load':
      return <LoadText tool={screen.tool} />
    case 'speed':
      return <SpeedReader docId={screen.docId} />
    case 'guided':
      return <GuidedReader docId={screen.docId} />
    default:
      // Replaced by the real screens in later tasks.
      return (
        <main className="screen">
          <button type="button" className="back" onClick={() => go({ name: 'home' })}>
            ← {t.back}
          </button>
          <p>{t.comingSoon}</p>
        </main>
      )
  }
}

export default function App({ repo }: { repo?: Repo }) {
  return (
    <AppProvider repo={repo}>
      <Router />
    </AppProvider>
  )
}
