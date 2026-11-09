import type { Repo } from './storage/repo'
import { Articles } from './ui/Articles'
import { AppProvider, useApp } from './ui/AppContext'
import { Calendar } from './ui/Calendar'
import { GuidedReader } from './ui/GuidedReader'
import { Home } from './ui/Home'
import { LoadText } from './ui/LoadText'
import { SettingsScreen } from './ui/SettingsScreen'
import { SpeedReader } from './ui/SpeedReader'

function Router() {
  const { screen } = useApp()
  switch (screen.name) {
    case 'home':
      return <Home />
    case 'load':
      return <LoadText tool={screen.tool} />
    case 'speed':
      return <SpeedReader docId={screen.docId} />
    case 'guided':
      return <GuidedReader docId={screen.docId} />
    case 'calendar':
      return <Calendar />
    case 'articles':
      return <Articles topic={screen.topic} />
    case 'settings':
      return <SettingsScreen />
  }
}

export default function App({ repo }: { repo?: Repo }) {
  return (
    <AppProvider repo={repo}>
      <Router />
    </AppProvider>
  )
}
