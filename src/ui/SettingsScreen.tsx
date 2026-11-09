import { useEffect, useState } from 'react'
import type { Settings, Theme } from '../domain/types'
import { exportProgress, importProgress, parseSnapshot, snapshotFileName } from '../storage/exportImport'
import { readFile } from '../text/loadFile'
import { useApp } from './AppContext'
import { t } from './strings'

const THEMES: Theme[] = ['auto', 'light', 'dark']
const STUDY_RANGE: [number, number] = [5, 60]
const BREAK_RANGE: [number, number] = [1, 30]
const within = (n: number, [min, max]: [number, number]) => Number.isInteger(n) && n >= min && n <= max

export function SettingsScreen() {
  const { repo, settings, refresh, go } = useApp()
  const [study, setStudy] = useState(String(settings.studyMinutes))
  const [rest, setRest] = useState(String(settings.breakMinutes))
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => setStudy(String(settings.studyMinutes)), [settings.studyMinutes])
  useEffect(() => setRest(String(settings.breakMinutes)), [settings.breakMinutes])

  async function save(patch: Partial<Settings>) {
    await repo.saveSettings({ ...(await repo.getSettings()), ...patch })
    await refresh()
  }

  async function download() {
    const now = new Date()
    const snapshot = await exportProgress(repo, now)
    const file = new File([JSON.stringify(snapshot, null, 2)], snapshotFileName(now), { type: 'application/json' })

    // Phones: blob downloads are unreliable (especially from a home-screen app), so use the share sheet.
    if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: t.settingsScreen.shareTitle })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return // the user closed the sheet
      }
    }
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  async function chooseBackup(file: File) {
    setError(null)
    setMessage(null)
    try {
      const text = await readFile<string>(file, 'text')
      parseSnapshot(text) // validate first: a bad file never reaches the confirmation
      setPending(text)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  async function replace() {
    if (pending === null) return
    try {
      await importProgress(repo, pending)
      await refresh()
      setMessage(t.settingsScreen.imported)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
    setPending(null)
  }

  return (
    <main className="screen">
      <header className="screen-header">
        <button type="button" className="back" onClick={() => go({ name: 'home' })}>
          ← {t.back}
        </button>
        <h1>{t.settingsScreen.title}</h1>
      </header>

      <section className="settings-section">
        <h2 id="theme-title">{t.settingsScreen.theme}</h2>
        <div role="radiogroup" aria-labelledby="theme-title" className="segmented">
          {THEMES.map((th) => (
            <label key={th} className={settings.theme === th ? 'on' : ''}>
              <input
                type="radio"
                name="theme"
                className="visually-hidden"
                checked={settings.theme === th}
                onChange={() => void save({ theme: th })}
              />
              {t.settingsScreen.themes[th]}
            </label>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <h2>{t.settingsScreen.pomodoro}</h2>
        <label className="field">
          <span>{t.settingsScreen.studyMinutes}</span>
          <input
            type="number"
            inputMode="numeric"
            min={STUDY_RANGE[0]}
            max={STUDY_RANGE[1]}
            value={study}
            onChange={(e) => {
              setStudy(e.target.value)
              if (within(Number(e.target.value), STUDY_RANGE)) void save({ studyMinutes: Number(e.target.value) })
            }}
          />
        </label>
        <label className="field">
          <span>{t.settingsScreen.breakMinutes}</span>
          <input
            type="number"
            inputMode="numeric"
            min={BREAK_RANGE[0]}
            max={BREAK_RANGE[1]}
            value={rest}
            onChange={(e) => {
              setRest(e.target.value)
              if (within(Number(e.target.value), BREAK_RANGE)) void save({ breakMinutes: Number(e.target.value) })
            }}
          />
        </label>
      </section>

      <section className="settings-section">
        <h2>{t.settingsScreen.progress}</h2>
        <p className="muted">{t.settingsScreen.exportHint}</p>
        <button type="button" className="btn" onClick={() => void download()}>
          {t.settingsScreen.export}
        </button>
        <label className="btn">
          {t.settingsScreen.import}
          <input
            type="file"
            className="visually-hidden"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void chooseBackup(file)
            }}
          />
        </label>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {message && <p role="status">{message}</p>}
      </section>

      {pending !== null && (
        <div className="overlay">
          <div role="dialog" aria-modal="true" aria-label={t.settingsScreen.import} className="dialog">
            <p>{t.settingsScreen.confirm}</p>
            <div className="dialog-actions">
              <button type="button" className="btn" onClick={() => setPending(null)}>
                {t.settingsScreen.cancel}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => void replace()}>
                {t.settingsScreen.replace}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
