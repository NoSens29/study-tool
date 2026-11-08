import { useEffect, useState } from 'react'
import type { DocumentRecord, Tool } from '../domain/types'
import { loadFile, loadPaste, type LoadedText } from '../text/loadFile'
import { useApp } from './AppContext'
import { t } from './strings'

const wordCount = (text: string) => Math.max(1, text.split(/\s+/).filter(Boolean).length)

export function LoadText({ tool }: { tool: Tool }) {
  const { repo, settings, go } = useApp()
  const [recent, setRecent] = useState<DocumentRecord[]>([])
  const [paste, setPaste] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void repo.listDocuments().then(setRecent)
  }, [repo])

  const open = (docId: string) => go({ name: tool === 'speed' ? 'speed' : 'guided', docId })

  async function start(read: () => Promise<LoadedText> | LoadedText) {
    setError(null)
    setBusy(true)
    try {
      const loaded = await read()
      const now = new Date().toISOString()
      const doc: DocumentRecord = {
        id: crypto.randomUUID(),
        userId: settings.userId,
        name: loaded.name,
        kind: loaded.kind,
        text: loaded.text,
        emphasized: loaded.emphasized,
        position: 0,
        addedAt: now,
        lastOpenedAt: now,
      }
      await repo.saveDocument(doc)
      open(doc.id)
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : t.load.unexpected)
      setBusy(false)
    }
  }

  async function reopen(doc: DocumentRecord) {
    await repo.saveDocument({ ...doc, lastOpenedAt: new Date().toISOString() })
    open(doc.id)
  }

  return (
    <main className="screen">
      <header className="screen-header">
        <button type="button" className="back" onClick={() => go({ name: 'home' })}>
          ← {t.back}
        </button>
        <h1>{tool === 'speed' ? t.tools.speed : t.tools.guided}</h1>
      </header>

      <label className="btn btn-primary">
        {t.load.openFile}
        <input
          type="file"
          className="visually-hidden"
          accept=".pdf,.txt,.md"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void start(() => loadFile(file))
          }}
        />
      </label>

      <label className="paste">
        <span>{t.load.pasteLabel}</span>
        <textarea rows={5} value={paste} onChange={(e) => setPaste(e.target.value)} />
      </label>
      <button
        type="button"
        className="btn"
        disabled={busy || paste.trim() === ''}
        onClick={() => void start(() => loadPaste(paste))}
      >
        {t.load.pasteButton}
      </button>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      {recent.length > 0 && (
        <section>
          <h2>{t.load.recent}</h2>
          <ul className="recent">
            {recent.map((d) => (
              <li key={d.id}>
                <button type="button" className="card" onClick={() => void reopen(d)}>
                  <strong>{d.name}</strong>
                  <span>{Math.round((d.position / wordCount(d.text)) * 100)}%</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
