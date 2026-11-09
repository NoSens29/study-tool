import { useState } from 'react'
import type { MemoryAnswer } from '../domain/types'
import { formatDuration } from '../progress/duration'
import { finishSession, type FinishInput } from '../session/finishSession'
import { totals } from '../session/summary'
import { useApp } from './AppContext'
import { t } from './strings'

export type EndData = Omit<FinishInput, 'memory' | 'endedAt'>

const ANSWERS: Array<[MemoryAnswer, string]> = [
  ['good', t.end.good],
  ['regular', t.end.regular],
  ['bad', t.end.bad],
]

/** "How much do you remember?" — saves the session once an answer is chosen. */
export function EndSession({
  data,
  onDone,
  onCancel,
  showResult = false,
}: {
  data: EndData
  onDone(): void
  onCancel?(): void
  /** After the answer, show how many sessions and how much time in total before finishing. */
  showResult?: boolean
}) {
  const { repo } = useApp()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ sessions: number; totalMs: number; thisMs: number } | null>(null)

  async function choose(memory: MemoryAnswer) {
    if (busy) return
    setBusy(true)
    const record = await finishSession(repo, { ...data, endedAt: new Date(), memory })
    if (!showResult) return onDone()
    setResult({
      ...totals(await repo.listSessions()),
      thisMs: Date.parse(record.endedAt) - Date.parse(record.startedAt),
    })
  }

  if (result) {
    return (
      <div className="overlay">
        <div role="dialog" aria-modal="true" aria-labelledby="result-title" className="dialog">
          <h2 id="result-title">{t.end.resultTitle}</h2>
          <p>{t.end.thisSession(formatDuration(result.thisMs))}</p>
          <p>{t.end.sessions(result.sessions)}</p>
          <p>{t.end.totalTime(formatDuration(result.totalMs))}</p>
          <button type="button" className="btn btn-primary" onClick={onDone}>
            {t.end.done}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="overlay">
      <div role="dialog" aria-modal="true" aria-labelledby="end-title" className="dialog">
        <h2 id="end-title">{t.end.title}</h2>
        <div className="dialog-actions">
          {ANSWERS.map(([memory, label]) => (
            <button key={memory} type="button" className="btn" disabled={busy} onClick={() => void choose(memory)}>
              {label}
            </button>
          ))}
        </div>
        {onCancel && (
          <button type="button" className="btn btn-quiet" disabled={busy} onClick={onCancel}>
            {t.end.keepReading}
          </button>
        )}
      </div>
    </div>
  )
}
