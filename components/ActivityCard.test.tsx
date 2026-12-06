// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import ActivityCard from './ActivityCard'
import type { Activity, Media } from '@/payload-types'

const activity = (over: Partial<Activity> = {}): Activity =>
  ({ id: 'a1', name: 'Podpisz Pakt', description: 'Opis', visible: true, updatedAt: '', createdAt: '', ...over }) as Activity
const image = { id: 'm1', url: '/api/media/file/pakt.webp', alt: 'Rodzice', updatedAt: '', createdAt: '' } as Media
const render = (a: Activity) => {
  const el = document.createElement('div')
  el.innerHTML = renderToStaticMarkup(<ActivityCard activity={a} />)
  return el
}

describe('ActivityCard', () => {
  it('shows name, description, image and link', () => {
    const el = render(activity({ image, link: '/podpisz-pakt' }))
    expect(el.querySelector('h3')?.textContent).toBe('Podpisz Pakt')
    expect(el.querySelector('p')?.textContent).toBe('Opis')
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/podpisz-pakt')
    const img = el.querySelector('img')!
    expect(img.getAttribute('alt')).toBe('Rodzice')
    expect(decodeURIComponent(img.getAttribute('src')!)).toContain('/api/media/file/pakt.webp')
  })

  it('falls back to the activity name as alt text', () => {
    expect(render(activity({ image: { ...image, alt: '' } })).querySelector('img')?.getAttribute('alt')).toBe('Podpisz Pakt')
  })

  it('renders without an image (missing, not populated, or without a url) and without a link', () => {
    for (const img of [null, 'm1', { ...image, url: null }] as Activity['image'][]) {
      const el = render(activity({ image: img }))
      expect(el.querySelector('img')).toBeNull()
      expect(el.querySelector('h3')?.textContent).toBe('Podpisz Pakt')
    }
    expect(render(activity()).querySelector('a')).toBeNull()
  })
})
