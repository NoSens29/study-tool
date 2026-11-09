import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { BoldMode, DocumentRecord, Settings } from '../domain/types'
import { findKeywords } from '../text/keywords'
import { pacerMode } from '../reader/pacer'
import { voiceWpm } from '../tts/rate'
import { tokenize } from '../text/tokenize'
import { createNarrator, type Narrator } from '../tts/narrator'
import { pickVoice, watchVoices } from '../tts/voices'
import { useApp } from './AppContext'
import { GuidedHelp } from './GuidedHelp'
import { GuidedText } from './GuidedText'
import { EndSession, type EndData } from './EndSession'
import { MissingDoc } from './MissingDoc'
import { PomodoroBar } from './PomodoroBar'
import { t } from './strings'
import { useDocument } from './useDocument'
import { usePacer } from './usePacer'
import { usePomodoro } from './usePomodoro'
import { usePositionSaver } from './usePositionSaver'
import { SpeedControl, VoicePicker } from './VoiceControls'

const BOLD_MODES: Array<[BoldMode, string]> = [
  ['keywords', t.guided.keywords],
  ['bionic', t.guided.bionic],
  ['off', t.guided.off],
]

const NO_VOICES_WAIT_MS = 1500

export function GuidedReader({ docId }: { docId: string }) {
  const doc = useDocument(docId)
  if (doc === undefined) return null
  if (doc === null) return <MissingDoc />
  return <Reader doc={doc} />
}

function Reader({ doc }: { doc: DocumentRecord }) {
  const { repo, go, settings, refresh } = useApp()
  const tokens = useMemo(() => tokenize(doc.text, doc.emphasized), [doc])
  const keywords = useMemo(() => findKeywords(tokens), [tokens])
  const startedAt = useRef(new Date())

  const synth = 'speechSynthesis' in window ? window.speechSynthesis : undefined
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(null)
  useEffect(() => {
    if (!synth) {
      setVoices([])
      return
    }
    // Voices can show up at any time after page load, so keep listening for the whole visit;
    // the "no voices" notice appears only if none arrived after a short wait.
    const stop = watchVoices(synth, setVoices)
    const timer = setTimeout(() => setVoices((v) => v ?? []), NO_VOICES_WAIT_MS)
    return () => {
      stop()
      clearTimeout(timer)
    }
  }, [synth])
  const voice = voices ? pickVoice(voices, settings.voiceURI) : null

  const [current, setCurrent] = useState(doc.position < tokens.length ? doc.position : 0)
  const currentRef = useRef(current)
  const [playing, setPlaying] = useState(false)
  const playingRef = useRef(false)
  playingRef.current = playing
  const [reachedEnd, setReachedEnd] = useState(false)
  // Local copy so the bold style changes at once; saving it is asynchronous.
  const [mode, setMode] = useState<BoldMode>(settings.boldMode)
  const [ending, setEnding] = useState<{ data: EndData; canCancel: boolean } | null>(null)
  const [showHelp, setShowHelp] = useState(false)
  const pomo = usePomodoro(settings)
  const narrator = useRef<Narrator | null>(null)

  // Fast reading (325 wpm and up) switches the voice off and highlights whole lines instead.
  const wpm = voiceWpm(settings.voiceRate)
  const pacer = pacerMode(wpm)
  const silent = pacer !== 'voice'

  const hasVoice = voice !== null
  const voiceRef = useRef(voice)
  voiceRef.current = voice
  useEffect(() => {
    if (!synth || !voiceRef.current) return
    const n = createNarrator({
      synth,
      tokens,
      voice: voiceRef.current,
      rate: settings.voiceRate,
      onWord: (i) => {
        currentRef.current = i
        setCurrent(i)
      },
      onEnd: () => {
        setPlaying(false)
        setReachedEnd(true)
      },
      onStop: () => setPlaying(false),
    })
    narrator.current = n
    return () => {
      n.stop()
      narrator.current = null
    }
    // The narrator is rebuilt only when the text or the availability of voices changes;
    // voice and rate changes are applied to it below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [synth, tokens, hasVoice])
  useEffect(() => {
    if (voice) narrator.current?.setVoice(voice)
  }, [voice])
  useEffect(() => {
    if (silent) narrator.current?.pause() // the pacer takes over; never speak at these speeds
    narrator.current?.setRate(settings.voiceRate)
  }, [settings.voiceRate, silent])
  // Back below the threshold while playing: the voice resumes from the word the pacer reached.
  const wasSilent = useRef(silent)
  useEffect(() => {
    if (wasSilent.current && !silent && playingRef.current) narrator.current?.play(currentRef.current)
    wasSilent.current = silent
  }, [silent])

  usePacer({
    active: playing && silent,
    wpm,
    total: tokens.length,
    startRef: currentRef,
    onWord: (i) => {
      currentRef.current = i
      setCurrent(i)
    },
    onEnd: () => {
      setPlaying(false)
      setReachedEnd(true)
    },
  })

  // The voice stops during breaks, the break/combo choice, and the end question.
  const blocked = pomo.state.phase !== 'study' || ending !== null
  useEffect(() => {
    if (blocked) {
      narrator.current?.pause()
      setPlaying(false)
    }
  }, [blocked])

  const savePosition = usePositionSaver(doc, current, reachedEnd)

  function beginEnding(canCancel: boolean, reached: boolean) {
    narrator.current?.pause()
    setPlaying(false)
    setEnding({
      canCancel,
      data: {
        tool: 'guided',
        documentId: doc.id,
        startedAt: startedAt.current,
        startWpm: null,
        endWpm: null,
        voiceRate: settings.voiceRate,
        blocksCompleted: pomo.state.blocksCompleted,
        maxCombo: pomo.state.maxCombo,
        reachedEnd: reached,
      },
    })
  }
  useEffect(() => {
    if (reachedEnd && !ending) beginEnding(false, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reachedEnd])

  // Leaving after a completed block still counts: ask the question instead of dropping the session.
  const leave = () => (pomo.state.blocksCompleted >= 1 ? beginEnding(true, false) : go({ name: 'home' }))

  function togglePlay() {
    if (playing) {
      narrator.current?.pause()
      setPlaying(false)
    } else if (silent) {
      setPlaying(true)
    } else if (narrator.current) {
      narrator.current.play(currentRef.current)
      setPlaying(true)
    }
  }

  const onTap = useCallback(
    (index: number) => {
      if (playing && !silent) {
        narrator.current?.jumpTo(index)
      } else {
        currentRef.current = index
        setCurrent(index)
      }
    },
    [playing, silent],
  )

  async function saveSetting(patch: Partial<Settings>) {
    await repo.saveSettings({ ...(await repo.getSettings()), ...patch })
    await refresh()
  }

  return (
    <main className="screen guided">
      <header className="screen-header">
        <button type="button" className="back" onClick={leave}>
          ← {t.back}
        </button>
        <h1>{doc.name}</h1>
        <button
          type="button"
          className="icon-btn help-btn"
          aria-label={t.help.open}
          aria-expanded={showHelp}
          onClick={() => setShowHelp((v) => !v)}
        >
          ?
        </button>
      </header>
      {showHelp && <GuidedHelp />}

      <PomodoroBar pomo={pomo} resettable />

      <div role="group" aria-label={t.guided.boldGroup} className="segmented">
        {BOLD_MODES.map(([m, label]) => (
          <button
            key={m}
            type="button"
            className="btn"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m)
              void saveSetting({ boldMode: m })
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {voices !== null && voices.length === 0 ? (
        <p role="alert" className="error">
          {t.guided.noVoices}
        </p>
      ) : (
        voices && (
          <VoicePicker voices={voices} voice={voice} onVoice={(v) => void saveSetting({ voiceURI: v.voiceURI })} />
        )
      )}

      <GuidedText
        tokens={tokens}
        keywords={keywords}
        mode={mode}
        current={current}
        lines={pacer === 'line' ? 1 : pacer === 'lines2' ? 2 : 0}
        onTap={onTap}
      />

      <div className="sticky-controls">
        {voices !== null && (
          <SpeedControl rate={settings.voiceRate} onRate={(r) => void saveSetting({ voiceRate: r })} />
        )}
        <div className="reader-controls">
          <button type="button" className="btn btn-primary" disabled={blocked || (!hasVoice && !silent)} onClick={togglePlay}>
            {playing ? t.reader.pause : t.reader.play}
          </button>
          <button type="button" className="btn" disabled={ending !== null} onClick={() => beginEnding(true, false)}>
            <span aria-hidden="true">⏹</span> {t.guided.stop}
          </button>
        </div>
      </div>

      {ending && (
        <EndSession
          data={ending.data}
          showResult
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
