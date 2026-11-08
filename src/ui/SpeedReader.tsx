import { useEffect, useMemo, useRef, useState } from 'react'
import type { DocumentRecord } from '../domain/types'
import { faster, initSpeed, pause, play, repeatPhrase, slower, tick } from '../reader/speedEngine'
import { tokenize } from '../text/tokenize'
import { useApp } from './AppContext'
import { EndSession, type EndData } from './EndSession'
import { PomodoroBar } from './PomodoroBar'
import { t } from './strings'
import { usePomodoro } from './usePomodoro'

const SAVE_EVERY_WORDS = 10
const TICK_MS = 50

export function SpeedReader({ docId }: { docId: string }) {
  const { repo, go } = useApp()
  const [doc, setDoc] = useState<DocumentRecord | null | undefined>(undefined)

  useEffect(() => {
    void repo.getDocument(docId).then((d) => setDoc(d ?? null))
  }, [repo, docId])

  if (doc === undefined) return null
  if (doc === null) {
    return (
      <main className="screen">
        <button type="button" className="back" onClick={() => go({ name: 'home' })}>
          ← {t.back}
        </button>
        <p>{t.reader.missing}</p>
      </main>
    )
  }
  return <Reader doc={doc} />
}

function Reader({ doc }: { doc: DocumentRecord }) {
  const { repo, go, summary, settings, refresh } = useApp()
  const tokens = useMemo(() => tokenize(doc.text, doc.emphasized), [doc])
  const startIndex = doc.position < tokens.length - 1 ? doc.position : 0
  const startWpm = useRef(summary.currentSpeedWpm)
  const startedAt = useRef(new Date())
  const [speed, setSpeed] = useState(() => initSpeed(summary.currentSpeedWpm, startIndex))
  const pomo = usePomodoro(settings)
  const [ending, setEnding] = useState<{ data: EndData; canCancel: boolean } | null>(null)

  const blocked = pomo.state.phase !== 'study' || ending !== null

  // Reading clock.
  useEffect(() => {
    const id = setInterval(() => setSpeed((s) => tick(s, tokens, Date.now())), TICK_MS)
    return () => clearInterval(id)
  }, [tokens])

  // Reading never runs during a break, the break/combo choice, or the end question.
  useEffect(() => {
    if (blocked) setSpeed(pause)
  }, [blocked])

  function beginEnding(canCancel: boolean) {
    setSpeed(pause)
    setEnding({
      canCancel,
      data: {
        tool: 'speed',
        documentId: doc.id,
        startedAt: startedAt.current,
        startWpm: startWpm.current,
        endWpm: speed.wpm,
        blocksCompleted: pomo.state.blocksCompleted,
        maxCombo: pomo.state.maxCombo,
        reachedEnd: speed.finished,
      },
    })
  }

  // Reaching the end of the text asks the memory question by itself.
  useEffect(() => {
    if (speed.finished && !ending) beginEnding(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speed.finished])

  // Remember where the reader is: every few words, before leaving, and when the screen closes.
  const latest = useRef({ index: speed.index, finished: speed.finished })
  latest.current = { index: speed.index, finished: speed.finished }
  const savePosition = () =>
    repo.saveDocument({ ...doc, position: latest.current.finished ? 0 : latest.current.index })
  useEffect(() => {
    if (speed.index > 0 && speed.index % SAVE_EVERY_WORDS === 0) void savePosition()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speed.index])
  useEffect(() => () => void savePosition(), []) // eslint-disable-line react-hooks/exhaustive-deps

  const word = tokens[speed.index]?.text ?? ''
  return (
    <main className="screen reader">
      <header className="screen-header">
        <button type="button" className="back" onClick={() => go({ name: 'home' })}>
          ← {t.back}
        </button>
        <h1>{doc.name}</h1>
      </header>

      <PomodoroBar pomo={pomo} />

      <div className="reader-stage">
        <span className="reader-word">{word}</span>
      </div>
      {pomo.state.phase === 'break' && <p className="muted">{t.reader.onBreak}</p>}
      <p className="reader-wpm">
        {speed.wpm} {t.stats.wpm}
      </p>
      <p className="muted reader-progress">
        {speed.index + 1} / {tokens.length}
      </p>

      <div className="reader-controls">
        <button type="button" className="btn" disabled={blocked} onClick={() => setSpeed(slower)}>
          {t.reader.slower}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={blocked}
          onClick={() => setSpeed((s) => (s.playing ? pause(s) : play(s, Date.now())))}
        >
          {speed.playing ? t.reader.pause : t.reader.play}
        </button>
        <button type="button" className="btn" disabled={blocked} onClick={() => setSpeed(faster)}>
          {t.reader.faster}
        </button>
      </div>
      <div className="reader-controls">
        <button type="button" className="btn" disabled={blocked} onClick={() => setSpeed((s) => repeatPhrase(s, tokens))}>
          {t.reader.repeat}
        </button>
        <button type="button" className="btn" disabled={ending !== null} onClick={() => beginEnding(true)}>
          {t.reader.finish}
        </button>
      </div>

      {ending && (
        <EndSession
          data={ending.data}
          onCancel={ending.canCancel ? () => setEnding(null) : undefined}
          onDone={async () => {
            await savePosition()
            await refresh()
            go({ name: 'home' })
          }}
        />
      )}
    </main>
  )
}
