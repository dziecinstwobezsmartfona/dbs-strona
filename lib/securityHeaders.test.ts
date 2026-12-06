import { describe, expect, it } from 'vitest'
import { contentSecurityPolicy, CSP_REPORT_PATH, securityHeaders } from './securityHeaders'

const asMap = (production: boolean) => new Map(securityHeaders({ production }).map((h) => [h.key, h.value]))
const directives = (csp: string) =>
  new Map(csp.split('; ').map((d) => { const [name, ...values] = d.split(' '); return [name, values] as const }))

describe('securityHeaders', () => {
  it('sets the basic headers in every environment', () => {
    for (const production of [true, false]) {
      const h = asMap(production)
      expect(h.get('X-Content-Type-Options')).toBe('nosniff')
      expect(h.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
      expect(h.get('X-Frame-Options')).toBe('SAMEORIGIN')
      expect(h.get('Permissions-Policy')).toBe('camera=(), microphone=(), geolocation=(), browsing-topics=()')
    }
  })

  it('sends HSTS only in production, without includeSubDomains or preload', () => {
    expect(asMap(true).get('Strict-Transport-Security')).toBe('max-age=31536000')
    expect(asMap(false).has('Strict-Transport-Security')).toBe(false)
  })

  it('sends the CSP as Report-Only, never enforced (yet)', () => {
    expect(asMap(true).has('Content-Security-Policy')).toBe(false)
    expect(asMap(true).get('Content-Security-Policy-Report-Only')).toBe(contentSecurityPolicy())
  })

  it('does not restrict what the YouTube iframes ask for', () => {
    expect(asMap(true).get('Permissions-Policy')).not.toMatch(/autoplay|encrypted-media|fullscreen/)
  })
})

describe('contentSecurityPolicy', () => {
  const prod = directives(contentSecurityPolicy())
  const dev = directives(contentSecurityPolicy({ development: true }))

  it('allows what the site uses: FaniMani, Google Fonts, YouTube', () => {
    expect(prod.get('script-src')).toContain('https://widget2.fanimani.pl')
    expect(prod.get('style-src')).toContain('https://fonts.googleapis.com')
    expect(prod.get('font-src')).toContain('https://fonts.gstatic.com')
    expect(prod.get('connect-src')).toContain('https://fanimani.pl')
    expect(prod.get('frame-src')).toEqual(expect.arrayContaining(['https://www.youtube.com', 'https://www.youtube-nocookie.com']))
  })

  it('locks down framing, plugins and base URLs, and reports to our endpoint', () => {
    expect(prod.get('frame-ancestors')).toEqual(["'self'"])
    expect(prod.get('object-src')).toEqual(["'none'"])
    expect(prod.get('base-uri')).toEqual(["'self'"])
    expect(prod.get('report-uri')).toEqual([CSP_REPORT_PATH])
  })

  it("allows eval and websockets only in development (React Refresh, HMR)", () => {
    expect(prod.get('script-src')).not.toContain("'unsafe-eval'")
    expect(dev.get('script-src')).toContain("'unsafe-eval'")
    expect(prod.get('connect-src')).not.toContain('ws:')
    expect(dev.get('connect-src')).toContain('ws:')
  })

  it('has no wildcard sources', () => {
    expect(contentSecurityPolicy()).not.toMatch(/(^|\s)(\*|https:|http:)(\s|;|$)/)
  })
})
