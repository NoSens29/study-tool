import { useEffect, useRef } from 'react'
import type { DocumentRecord } from '../domain/types'
import { useApp } from './AppContext'

const SAVE_EVERY_WORDS = 10

/**
 * Remembers where the reader is: every few words and when the screen closes.
 * Returns a function that saves right now (0 if the text was read to the end).
 */
export function usePositionSaver(doc: DocumentRecord, index: number, finished: boolean): () => Promise<void> {
  const { repo } = useApp()
  const latest = useRef({ index, finished })
  latest.current = { index, finished }
  const save = () => repo.saveDocument({ ...doc, position: latest.current.finished ? 0 : latest.current.index })

  useEffect(() => {
    if (index > 0 && index % SAVE_EVERY_WORDS === 0) void save()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])
  useEffect(() => () => void save(), []) // eslint-disable-line react-hooks/exhaustive-deps

  return save
}
