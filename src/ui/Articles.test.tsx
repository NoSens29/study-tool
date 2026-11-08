import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ARTICLES } from '../content/articles'
import { renderWithApp } from '../test/renderApp'
import { Articles } from './Articles'

describe('Articles', () => {
  it('lists every article as an external link that opens safely in a new tab', async () => {
    renderWithApp(<Articles />)
    const links = await screen.findAllByRole('link')
    expect(links).toHaveLength(ARTICLES.length)
    links.forEach((link, i) => {
      expect(link).toHaveAttribute('href', ARTICLES[i].url)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link.getAttribute('rel')).toContain('noopener')
    })
  })
})
