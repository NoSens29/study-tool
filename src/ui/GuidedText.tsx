import { memo, useEffect, useRef } from 'react'
import type { BoldMode, Token } from '../domain/types'
import { normalizeWord } from '../text/tokenize'
import { Word } from './Word'

interface Props {
  tokens: Token[]
  keywords: Set<string>
  mode: BoldMode
  current: number
  onTap(index: number): void
}

/** Keeps the spoken word comfortably inside the visible area, scrolling only when it drifts out. */
function keepInView(el: Element | null | undefined) {
  if (!el) return
  const { top, bottom } = el.getBoundingClientRect()
  const h = window.innerHeight
  // The sticky controls cover the bottom of the screen, so the comfortable band is the upper-middle.
  if (top >= h * 0.12 && bottom <= h * 0.6) return
  el.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
}

/**
 * The text itself. Memoised so the pomodoro clock (4 ticks a second) never re-renders thousands of
 * words: it only updates when the highlighted word, bold mode or text changes.
 */
export const GuidedText = memo(function GuidedText({ tokens, keywords, mode, current, onTap }: Props) {
  const text = useRef<HTMLParagraphElement>(null)
  useEffect(() => keepInView(text.current?.querySelector('[aria-current="true"]')), [current])
  return (
    <p className="guided-text" ref={text}>
      {tokens.map((token) => (
        <span key={token.index}>
          <Word
            token={token}
            mode={mode}
            isKey={keywords.has(normalizeWord(token.text))}
            current={token.index === current}
            onTap={onTap}
          />{' '}
        </span>
      ))}
    </p>
  )
})
