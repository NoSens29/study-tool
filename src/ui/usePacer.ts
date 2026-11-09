import { useEffect, useRef } from 'react'
import { advance } from '../reader/pacer'

interface Options {
  active: boolean
  wpm: number
  total: number
  /** Word to start from whenever the pacer (re)starts. */
  startRef: { current: number }
  onWord(index: number): void
  onEnd(): void
}

const TICK_MS = 50

/** Silent reading guide: walks through the words at `wpm` on wall-clock time. */
export function usePacer({ active, wpm, total, startRef, onWord, onEnd }: Options) {
  const handlers = useRef({ onWord, onEnd })
  handlers.current = { onWord, onEnd }

  useEffect(() => {
    if (!active) return
    let position = startRef.current
    let last = Date.now()
    const id = setInterval(() => {
      const now = Date.now()
      position = advance(position, now - last, wpm)
      last = now
      const index = Math.floor(position)
      if (index >= total) {
        clearInterval(id)
        handlers.current.onEnd()
      } else {
        handlers.current.onWord(index)
      }
    }, TICK_MS)
    return () => clearInterval(id)
  }, [active, wpm, total, startRef])
}
