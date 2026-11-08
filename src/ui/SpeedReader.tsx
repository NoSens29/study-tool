import { useEffect, useMemo, useRef, useState } from 'react'
import type { DocumentRecord } from '../domain/types'
import { faster, initSpeed, pause, play, repeatPhrase, slower, tick } from '../reader/speedEngine'
import { tokenize } from '../text/tokenize'
import { useApp } from './AppContext'
import { EndSession, type EndData } from './EndSession'
import { MissingDoc } from './MissingDoc'
import { PomodoroBar } from './PomodoroBar'
import { t } from './strings'
import { useDocument } from './useDocument'
import { usePomodoro } from './usePomodoro'
import { usePositionSaver } from './usePositionSaver'

const TICK_MS = 50

export function SpeedReader({ docId }: { docId: string }) {
  const doc = useDocument(docId)
  if (doc === undefined) return null
  if (doc === null) return <MissingDoc />
  return <Reader doc={doc} />
}

function Reader({ doc }: { doc: DocumentRecord }) {
  const { go, summary, settings, refresh } = useApp()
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
    const id = setInterval(() => {
      const now = Date.now() // read at the tick, not when React gets around to rendering it
      setSpeed((s) => tick(s, tokens, now))
    }, TICK_MS)
    return () => clearInterval(id)
  }, [tokens])

  // Reading never runs during a break, the break/combo choice, or the end question.
  useEffect(() => {
    if (blocked) setSpeed(pause)
  }, [blocked])

  // A locked phone or a hidden tab pauses the reading; it never runs on unseen.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') setSpeed(pause)
    }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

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

  const savePosition = usePositionSaver(doc, speed.index, speed.finished)

  // Leaving after a completed block still counts: ask the question instead of dropping the session.
  const leave = () => (pomo.state.blocksCompleted >= 1 ? beginEnding(true) : go({ name: 'home' }))

  const word = tokens[speed.index]?.text ?? ''
  return (
    <main className="screen reader">
      <header className="screen-header">
        <button type="button" className="back" onClick={leave}>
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
