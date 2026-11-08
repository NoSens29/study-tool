import { useState } from 'react'
import type { MemoryAnswer } from '../domain/types'
import { finishSession, type FinishInput } from '../session/finishSession'
import { useApp } from './AppContext'
import { t } from './strings'

export type EndData = Omit<FinishInput, 'memory' | 'endedAt'>

const ANSWERS: Array<[MemoryAnswer, string]> = [
  ['good', t.end.good],
  ['regular', t.end.regular],
  ['bad', t.end.bad],
]

/** "How much do you remember?" — saves the session once an answer is chosen. */
export function EndSession({ data, onDone, onCancel }: { data: EndData; onDone(): void; onCancel?(): void }) {
  const { repo } = useApp()
  const [busy, setBusy] = useState(false)

  async function choose(memory: MemoryAnswer) {
    if (busy) return
    setBusy(true)
    await finishSession(repo, { ...data, endedAt: new Date(), memory })
    onDone()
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
