import type { PomodoroApi } from './usePomodoro'
import { t } from './strings'

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function PomodoroBar({ pomo, resettable = false }: { pomo: PomodoroApi; resettable?: boolean }) {
  const { state, remaining, label } = pomo
  return (
    <section className="pomodoro" aria-label="Pomodoro">
      <div className="pomodoro-row">
        <span>{state.phase === 'break' ? t.pomodoro.break : t.pomodoro.study}</span>
        <span className="pomodoro-time" role="timer">
          {formatClock(remaining)}
        </span>
        {label && <span className="combo">{label} 🔥</span>}
        {resettable && state.phase === 'study' && (
          <button type="button" className="btn btn-small" onClick={pomo.restartBlock}>
            <span aria-hidden="true">↻</span> {t.pomodoro.reset}
          </button>
        )}
      </div>
      {state.phase === 'awaitingChoice' && (
        <div className="pomodoro-choice">
          <p>{t.pomodoro.done}</p>
          <button type="button" className="btn" onClick={pomo.takeBreak}>
            {t.pomodoro.takeBreak}
          </button>
          <button type="button" className="btn btn-primary" onClick={pomo.skipBreak}>
            {t.pomodoro.skip}
          </button>
        </div>
      )}
    </section>
  )
}
