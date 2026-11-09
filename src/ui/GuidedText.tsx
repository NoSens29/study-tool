import { memo, useEffect, useLayoutEffect, useRef } from 'react'
import type { BoldMode, Token } from '../domain/types'
import { normalizeWord } from '../text/tokenize'
import { Word } from './Word'

interface Props {
  tokens: Token[]
  keywords: Set<string>
  mode: BoldMode
  current: number
  /** 0 = highlight the spoken word; 1 or 2 = highlight that many whole screen lines. */
  lines: 0 | 1 | 2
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
const SAME_LINE_PX = 4

export const GuidedText = memo(function GuidedText({ tokens, keywords, mode, current, lines, onTap }: Props) {
  const text = useRef<HTMLParagraphElement>(null)
  const lit = useRef<Element[]>([])
  const litTop = useRef<number | null>(null)

  const clear = () => {
    lit.current.forEach((el) => el.classList.remove('line-hl'))
    lit.current = []
    litTop.current = null
  }
  // Layout (and so the lines) can change with the bold style, the number of lines or the window size.
  useEffect(() => {
    const onResize = clear
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  useLayoutEffect(clear, [lines, mode])
  useLayoutEffect(() => {
    const root = text.current
    if (!root || lines === 0) return clear()
    const wordAt = (i: number) => root.children[i]?.firstElementChild as HTMLElement | undefined
    const me = wordAt(current)
    if (!me) return
    // Same line as before: the highlight is already right, nothing to measure.
    if (litTop.current !== null && Math.abs(me.offsetTop - litTop.current) < SAME_LINE_PX && lit.current.includes(me)) return
    clear()
    const top = me.offsetTop
    litTop.current = top
    const group: Element[] = [me]
    for (let i = current - 1; i >= 0; i--) {
      const el = wordAt(i)
      if (!el || Math.abs(el.offsetTop - top) >= SAME_LINE_PX) break
      group.unshift(el)
    }
    let lineTop = top
    let linesSeen = 1
    for (let i = current + 1; i < tokens.length; i++) {
      const el = wordAt(i)
      if (!el) break
      if (Math.abs(el.offsetTop - lineTop) >= SAME_LINE_PX) {
        if (linesSeen >= lines) break
        linesSeen++
        lineTop = el.offsetTop
      }
      group.push(el)
    }
    group.forEach((el) => el.classList.add('line-hl'))
    lit.current = group
  }, [current, lines, mode, tokens.length])
  useEffect(() => keepInView(text.current?.querySelector('[aria-current="true"]')), [current])
  return (
    <p className={`guided-text${lines ? ' by-line' : ''}`} ref={text}>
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
