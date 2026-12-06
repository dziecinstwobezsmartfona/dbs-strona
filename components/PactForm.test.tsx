// @vitest-environment happy-dom
/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

import PactForm from './PactForm'

// a tiny registry: two voivodships, one with a full path down to two schools
const REGISTRY: Record<string, unknown> = {
  '': { voivodships: ['MAZOWIECKIE', 'OPOLSKIE'] },
  'voivodship=MAZOWIECKIE': { districts: ['Warszawa'] },
  'voivodship=OPOLSKIE': { districts: ['opolski'] },
  'voivodship=MAZOWIECKIE&district=Warszawa': { counties: ['Ursynów'] },
  'voivodship=MAZOWIECKIE&district=Warszawa&county=Ursyn%C3%B3w': { schools: [{ id: '101', name: 'SP 1' }, { id: '102', name: 'SP 2', detail: 'ul. Długa' }] },
}

let root: Root
let container: HTMLElement
let fetchMock: ReturnType<typeof vi.fn>
;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true

const flush = async () => { for (let i = 0; i < 5; i++) await act(async () => { await new Promise((r) => setTimeout(r, 0)) }) }
const selects = () => [...container.querySelectorAll('form select')] as HTMLSelectElement[]
const button = () => container.querySelector('button[type=submit]') as HTMLButtonElement
const choose = async (index: number, value: string) => {
  const s = selects()[index]
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(s, value)
    s.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await flush()
}
const type = async (id: string, value: string) => {
  const el = container.querySelector(`#${id}`) as HTMLInputElement
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await flush()
}
const consent = async () => { await act(async () => { (container.querySelector('input[type=checkbox]') as HTMLInputElement).click() }); await flush() }
const toSchool = async () => { await choose(0, 'MAZOWIECKIE'); await choose(1, 'Warszawa'); await choose(2, 'Ursynów'); await choose(3, '102') }
const fillPerson = async () => { await type('firstName', 'Ala'); await type('lastName', 'Kot'); await type('email', 'ala@example.com'); await consent() }

beforeEach(async () => {
  push.mockReset()
  fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.startsWith('/api/schools-registry')) return Response.json(REGISTRY[url.split('?')[1] ?? ''] ?? {})
    if (url === '/api/pakty') return Response.json({ success: true, body: JSON.parse(String(init?.body)) })
    throw new Error('unexpected ' + url)
  })
  vi.stubGlobal('fetch', fetchMock)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  await act(async () => root.render(<PactForm />))
  await flush()
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
})

describe('PactForm cascade', () => {
  it('loads and shows each level once its parent is chosen', async () => {
    expect(selects()).toHaveLength(1)
    expect([...selects()[0].options].map((o) => o.text)).toEqual(['Wybierz Województwo', 'MAZOWIECKIE', 'OPOLSKIE'])
    await choose(0, 'MAZOWIECKIE')
    expect([...selects()[1].options].map((o) => o.text)).toEqual(['Wybierz Powiat', 'Warszawa'])
    await choose(1, 'Warszawa')
    await choose(2, 'Ursynów')
    expect([...selects()[3].options].map((o) => o.text)).toEqual(['Wybierz Szkołę', 'Moje dzieci nie chodzą jeszcze do szkoły', 'SP 1', 'SP 2 — ul. Długa'])
  })

  it('clears the lower levels when a higher one changes', async () => {
    await toSchool()
    expect(selects().map((s) => s.value)).toEqual(['MAZOWIECKIE', 'Warszawa', 'Ursynów', '102', '1'])
    await choose(0, 'OPOLSKIE')
    // district is shown again, empty; county and school are hidden because their parents are empty
    expect(selects().map((s) => s.value)).toEqual(['OPOLSKIE', ''])
    expect([...selects()[1].options].map((o) => o.text)).toEqual(['Wybierz Powiat', 'opolski'])
    await choose(0, 'MAZOWIECKIE')
    await choose(1, 'Warszawa')
    expect(selects().map((s) => s.value)).toEqual(['MAZOWIECKIE', 'Warszawa', ''])
  })
})

describe('PactForm submit button: grey until the whole form is valid', () => {
  it('is disabled until every required field is valid', async () => {
    expect(button().disabled).toBe(true)
    await toSchool()
    expect(button().disabled).toBe(true)
    await type('firstName', 'Ala'); await type('lastName', 'Kot'); await type('email', 'ala@example.com')
    expect(button().disabled).toBe(true) // no consent yet
    await consent()
    expect(button().disabled).toBe(false)
  })

  it('goes grey again for an invalid email', async () => {
    await toSchool(); await fillPerson()
    await type('email', 'ala@')
    expect(button().disabled).toBe(true)
    await type('email', 'ala@example.com')
    expect(button().disabled).toBe(false)
  })

  it('goes grey again when a higher level change clears the school', async () => {
    await toSchool(); await fillPerson()
    expect(button().disabled).toBe(false)
    await choose(0, 'OPOLSKIE')
    expect(button().disabled).toBe(true)
    await choose(1, 'opolski') // district of the new voivodship; county still missing
    expect(button().disabled).toBe(true)
  })

  it('sends the chosen school and person, then goes to the thank-you page', async () => {
    await toSchool(); await fillPerson()
    await act(async () => { button().click() })
    await flush()
    const call = fetchMock.mock.calls.find(([url]) => url === '/api/pakty')!
    expect(JSON.parse(String(call[1].body))).toEqual({
      firstName: 'Ala', lastName: 'Kot', email: 'ala@example.com', schoolId: '102',
      voivodship: 'MAZOWIECKIE', district: 'Warszawa', county: 'Ursynów',
      numberOfChildren: 1, gdpr_consent: true, newsletter_consent: false, website: '',
    })
    expect(push).toHaveBeenCalledWith('/podpisz-pakt-dziekujemy')
  })
})
