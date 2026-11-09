import { useState } from 'react'
import { clampVoiceWpm, VOICE_WPM, voiceWpm, wpmToRate } from '../tts/rate'
import { t } from './strings'

interface Props {
  voices: SpeechSynthesisVoice[]
  voice: SpeechSynthesisVoice | null
  rate: number
  onVoice(v: SpeechSynthesisVoice): void
  onRate(rate: number): void
}

const isSpanish = (v: SpeechSynthesisVoice) => /^es([-_]|$)/i.test(v.lang)

type PickerProps = Pick<Props, 'voices' | 'voice' | 'onVoice'>

export function VoicePicker({ voices, voice, onVoice }: PickerProps) {
  const ordered = [...voices.filter(isSpanish), ...voices.filter((v) => !isSpanish(v))]
  return (
    <div className="voice-controls">
      <label>
        <span>{t.guided.voice}</span>
        <select
          value={voice?.voiceURI ?? ''}
          onChange={(e) => {
            const picked = voices.find((v) => v.voiceURI === e.target.value)
            if (picked) onVoice(picked)
          }}
        >
          {ordered.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}

export function SpeedControl({ rate, onRate }: Pick<Props, 'rate' | 'onRate'>) {
  // Local copies so the box follows the user even though saving is asynchronous.
  const [wpm, setWpm] = useState(() => voiceWpm(rate))
  const [text, setText] = useState(() => String(voiceWpm(rate)))
  const commit = (next: number, resetText = true) => {
    const clamped = clampVoiceWpm(next)
    setWpm(clamped)
    if (resetText) setText(String(clamped))
    if (clamped !== wpm) onRate(wpmToRate(clamped))
  }
  return (
      <div className="wpm-control">
        <span id="voice-wpm-label">{t.guided.voiceWpm}</span>
        <div className="wpm-row">
          <button type="button" className="btn" disabled={wpm <= VOICE_WPM.min} onClick={() => commit(wpm - VOICE_WPM.step)}>
            − {VOICE_WPM.step} {t.stats.wpm}
          </button>
          <input
            type="number"
            inputMode="numeric"
            aria-labelledby="voice-wpm-label"
            min={VOICE_WPM.min}
            max={VOICE_WPM.max}
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              const n = Number(e.target.value)
              if (Number.isInteger(n) && n >= VOICE_WPM.min && n <= VOICE_WPM.max) commit(n, false)
            }}
            onBlur={() => commit(text === '' ? wpm : Number(text))}
          />
          <button type="button" className="btn" disabled={wpm >= VOICE_WPM.max} onClick={() => commit(wpm + VOICE_WPM.step)}>
            + {VOICE_WPM.step} {t.stats.wpm}
          </button>
        </div>
      </div>
  )
}
