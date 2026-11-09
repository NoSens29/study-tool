import { useEffect, useState } from 'react'
import type { Settings } from '../domain/types'
import {
  comboLabel, pomodoroTick, remainingMs, restartBlock, skipBreak, startPomodoro, takeBreak, type PomodoroState,
} from '../pomodoro/pomodoro'

/** Runs the pomodoro on wall-clock time; re-syncs when the tab becomes visible again. */
export function usePomodoro(settings: Settings) {
  const [state, setState] = useState<PomodoroState>(() =>
    startPomodoro(settings.studyMinutes, settings.breakMinutes, Date.now()),
  )
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const sync = () => {
      const n = Date.now()
      setNow(n)
      setState((s) => pomodoroTick(s, n))
    }
    const id = setInterval(sync, 250)
    document.addEventListener('visibilitychange', sync)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  const apply = (fn: (s: PomodoroState, now: number) => PomodoroState) => () => {
    const n = Date.now()
    setNow(n)
    setState((s) => fn(s, n))
  }

  return {
    state,
    remaining: remainingMs(state, now),
    label: comboLabel(state),
    takeBreak: apply(takeBreak),
    skipBreak: apply(skipBreak),
    restartBlock: apply(restartBlock),
  }
}

export type PomodoroApi = ReturnType<typeof usePomodoro>
