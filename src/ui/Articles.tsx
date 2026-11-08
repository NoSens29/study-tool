import { ARTICLES } from '../content/articles'
import { useApp } from './AppContext'
import { t } from './strings'

export function Articles() {
  const { go } = useApp()
  return (
    <main className="screen">
      <header className="screen-header">
        <button type="button" className="back" onClick={() => go({ name: 'home' })}>
          ← {t.back}
        </button>
        <h1>{t.articles.title}</h1>
      </header>
      <p className="muted">{t.articles.intro}</p>
      <ul className="article-list">
        {ARTICLES.map((a) => (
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
