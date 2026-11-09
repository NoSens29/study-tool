import { useApp } from './AppContext'
import { Heatmap } from './Heatmap'
import { StatsBar } from './StatsBar'
import { t } from './strings'

export function Home() {
  const { go } = useApp()
  return (
    <main className="screen">
      <header className="home-header">
        <h1>{t.appName}</h1>
        <button type="button" className="icon-btn" aria-label={t.settings} onClick={() => go({ name: 'settings' })}>
          ⚙
        </button>
      </header>
      <StatsBar />
      <Heatmap />
      <div className="tool-list">
        <button type="button" className="card" onClick={() => go({ name: 'load', tool: 'speed' })}>
          <strong>⚡ {t.tools.speed}</strong>
          <span>{t.toolHints.speed}</span>
        </button>
        <button type="button" className="card" onClick={() => go({ name: 'load', tool: 'guided' })}>
          <strong>🎧 {t.tools.guided}</strong>
          <span>{t.toolHints.guided}</span>
        </button>
        <button type="button" className="card card-quiet" onClick={() => go({ name: 'articles', topic: 'speed' })}>
          <strong>🚀 {t.tools.speedArticles}</strong>
          <span>{t.toolHints.speedArticles}</span>
        </button>
        <button type="button" className="card card-quiet" onClick={() => go({ name: 'articles', topic: 'adhd' })}>
          <strong>📚 {t.tools.articles}</strong>
          <span>{t.toolHints.articles}</span>
        </button>
      </div>
    </main>
  )
}
