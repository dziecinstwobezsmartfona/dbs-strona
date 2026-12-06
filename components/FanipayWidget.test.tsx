// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"handleDisabledFileLoadingAsSuccess":true}}
// happy-dom never fetches the script (file loading is disabled); this only silences the "failed to load" log
import { act, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import FanipayWidget from './FanipayWidget'

const URL_A = 'https://widget2.fanimani.pl/AAA.js'
const URL_B = 'https://widget2.fanimani.pl/BBB.js'

let container: HTMLDivElement
let root: Root

const scripts = () => [...document.querySelectorAll<HTMLScriptElement>('script#fanimani-widget-script')]
const render = (scriptUrl: string) => {
  act(() => root.render(<FanipayWidget scriptUrl={scriptUrl} />))
  act(() => vi.runAllTimers()) // the script is inserted a tick after mount
}
// what the real script does when it runs
const simulateWidgetRun = () => {
  for (const id of ['fanipay-root', 'fm-widget-banner', 'fm-one-p-root']) {
    const el = document.createElement('div')
    el.id = id
    document.body.appendChild(el)
  }
  document.body.classList.add(
    'fanimani-widget-fanipay-loaded',
    'fanimani-widget-fanipay-embedded-loaded',
    'fanimani-widget-floatbanner-loaded',
    'fanimani-widget-onep-loaded',
  )
  document.body.style.paddingTop = '71px'
}
const leftovers = () => document.querySelectorAll('#fanipay-root, #fm-widget-banner, #fm-one-p-root').length

beforeEach(() => {
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  vi.useFakeTimers()
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  document.body.innerHTML = ''
  document.body.className = ''
  document.body.removeAttribute('style')
  vi.useRealTimers()
})

describe('FanipayWidget', () => {
  it('renders the mount point and inserts exactly one script, without a cache-buster', () => {
    render(URL_A)
    expect(container.querySelector('#fanipay-widget')).not.toBeNull()
    expect(scripts()).toHaveLength(1)
    expect(scripts()[0].getAttribute('src')).toBe(URL_A)
    expect(scripts()[0].async).toBe(true)
  })

  it('removes the script and everything the widget added on unmount', () => {
    render(URL_A)
    simulateWidgetRun()
    act(() => root.unmount())
    expect(scripts()).toHaveLength(0)
    expect(leftovers()).toBe(0)
    expect(document.body.className).toBe('')
    expect(document.body.style.paddingTop).toBe('')
    root = createRoot(container) // for afterEach
  })

  it('does not accumulate over repeated visits', () => {
    for (let visit = 0; visit < 3; visit++) {
      render(URL_A)
      simulateWidgetRun()
      expect(scripts()).toHaveLength(1)
      expect(leftovers()).toBe(3)
      act(() => root.unmount())
      root = createRoot(container)
    }
  })

  it('restores a body padding that was there before', () => {
    document.body.style.paddingTop = '5px'
    render(URL_A)
    simulateWidgetRun()
    act(() => root.unmount())
    expect(document.body.style.paddingTop).toBe('5px')
    root = createRoot(container)
  })

  it('inserts the script only once under StrictMode (mount, unmount, mount)', () => {
    act(() => root.render(<StrictMode><FanipayWidget scriptUrl={URL_A} /></StrictMode>))
    act(() => vi.runAllTimers())
    expect(scripts()).toHaveLength(1)
  })

  it('never inserts the script when unmounted before the next tick', () => {
    act(() => root.render(<FanipayWidget scriptUrl={URL_A} />))
    act(() => root.unmount())
    act(() => vi.runAllTimers())
    expect(scripts()).toHaveLength(0)
    root = createRoot(container)
  })

  it('swaps the script when the widget ID changes', () => {
    render(URL_A)
    render(URL_B)
    expect(scripts().map((s) => s.getAttribute('src'))).toEqual([URL_B])
  })
})
