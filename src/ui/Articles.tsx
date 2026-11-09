import { ARTICLES, SPEED_ARTICLES } from '../content/articles'
import { useApp } from './AppContext'
import { t } from './strings'

export function Articles({ topic: given }: { topic?: 'adhd' | 'speed' } = {}) {
  const { go, screen } = useApp()
  const topic = given ?? (screen.name === 'articles' ? screen.topic : undefined) ?? 'adhd'
  const list = topic === 'speed' ? SPEED_ARTICLES : ARTICLES
  const text = topic === 'speed' ? t.articles.speed : t.articles.adhd
  return (
    <main className="screen">
      <header className="screen-header">
        <button type="button" className="back" onClick={() => go({ name: 'home' })}>
          ← {t.back}
        </button>
        <h1>{text.title}</h1>
      </header>
      <p className="muted">{text.intro}</p>
      <ul className="article-list">
        {list.map((a) => (
          <li key={a.url}>
            <a className="card" href={a.url} target="_blank" rel="noopener noreferrer" lang={a.lang}>
              <strong>{a.title}</strong>
              <span>
                {a.source} · {a.lang.toUpperCase()}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  )
}
