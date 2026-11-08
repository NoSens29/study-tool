import { useEffect, useState } from 'react'
import type { DocumentRecord } from '../domain/types'
import { useApp } from './AppContext'

/** undefined while loading, null when the document no longer exists. */
export function useDocument(docId: string): DocumentRecord | null | undefined {
  const { repo } = useApp()
  const [doc, setDoc] = useState<DocumentRecord | null | undefined>(undefined)
  useEffect(() => {
    void repo.getDocument(docId).then((d) => setDoc(d ?? null))
  }, [repo, docId])
  return doc
}
