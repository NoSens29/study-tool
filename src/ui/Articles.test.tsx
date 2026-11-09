import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ARTICLES, SPEED_ARTICLES } from '../content/articles'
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

describe('Articles on reading faster', () => {
  it('shows the reading speed list under its own title when opened with that topic', async () => {
    renderWithApp(<Articles />, undefined, { name: 'articles', topic: 'speed' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Leer más rápido' })).toBeInTheDocument()
    const links = screen.getAllByRole('link')
    expect(links.map((l) => l.getAttribute('href'))).toEqual(SPEED_ARTICLES.map((a) => a.url))
  })
})
