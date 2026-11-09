import { useState } from 'react'
import { voiceWpm } from '../tts/rate'
import { t } from './strings'

interface Props {
  voices: SpeechSynthesisVoice[]
  voice: SpeechSynthesisVoice | null
  rate: number
  onVoice(v: SpeechSynthesisVoice): void
  onRate(rate: number): void
}

const isSpanish = (v: SpeechSynthesisVoice) => /^es([-_]|$)/i.test(v.lang)

export function VoiceControls({ voices, voice, rate, onVoice, onRate }: Props) {
  // Local copy so the slider follows the finger even though saving is asynchronous.
  const [localRate, setLocalRate] = useState(rate)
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
      <label>
        <span>
          {t.guided.voiceRate}: {localRate.toFixed(1)}× · ≈ {voiceWpm(localRate)} {t.stats.wpm}
        </span>
        <input
          type="range"
          aria-label={t.guided.voiceRate}
          min={0.5}
          max={2}
          step={0.1}
          value={localRate}
          onChange={(e) => {
            const next = Number(e.target.value)
            setLocalRate(next)
            onRate(next)
          }}
        />
      </label>
    </div>
  )
}
