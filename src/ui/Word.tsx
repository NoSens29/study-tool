import { memo, type ReactNode } from 'react'
import type { BoldMode, Token } from '../domain/types'
import { bionicSplit } from '../text/bionic'

interface Props {
  token: Token
  mode: BoldMode
  isKey: boolean
  current: boolean
  onTap(index: number): void
}

export const Word = memo(function Word({ token, mode, isKey, current, onTap }: Props) {
  let content: ReactNode = token.text
  if (mode === 'keywords' && isKey) {
    content = <b>{token.text}</b>
  } else if (mode === 'bionic') {
    const [bold, rest] = bionicSplit(token.text)
    content = (
      <>
        <b>{bold}</b>
        {rest}
      </>
    )
  }
  return (
    <span className="word" aria-current={current ? 'true' : undefined} onClick={() => onTap(token.index)}>
      {content}
    </span>
  )
})
