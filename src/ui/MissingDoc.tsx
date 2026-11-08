import { useApp } from './AppContext'
import { t } from './strings'

export function MissingDoc() {
  const { go } = useApp()
  return (
    <main className="screen">
      <button type="button" className="back" onClick={() => go({ name: 'home' })}>
        ← {t.back}
      </button>
      <p>{t.reader.missing}</p>
    </main>
  )
}
