import { useApp } from './AppContext'
import { voiceWpm } from '../tts/rate'
import { Flame } from './Flame'
import { t } from './strings'

export function StatsBar() {
  const { summary, go } = useApp()
  const off = summary.streak === 0
  return (
    <div className="stats-bar">
      <button
        type="button"
        className={`stat stat-streak${off ? ' off' : ''}`}
        data-level={summary.level.id}
        aria-label={t.stats.streak(summary.streak)}
        onClick={() => go({ name: 'calendar' })}
      >
        <Flame color={summary.level.color} off={off} />
        <span>{summary.streak}</span>
      </button>
      <div className="stat" title={t.stats.speed}>
        <span aria-hidden="true">⚡</span>
        <span>
          {summary.currentSpeedWpm} {t.stats.wpm}
        </span>
      </div>
      <div className="stat" title={t.stats.voice}>
        <span aria-hidden="true">🎧</span>
        <span>
          {voiceWpm(summary.currentVoiceRate)} {t.stats.wpm}
        </span>
      </div>
      <div className="stat" title={t.stats.memory}>
        <span aria-hidden="true">🧠</span>
        <span>{summary.memory === null ? '—' : `${summary.memory}%`}</span>
      </div>
    </div>
  )
}
