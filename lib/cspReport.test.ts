import { describe, expect, it } from 'vitest'
import { createDeduper, formatViolation, parseCspReport } from './cspReport'

const legacy = (fields: Record<string, unknown>) => ({ 'csp-report': fields })

describe('parseCspReport', () => {
  it('reads the report-uri format and keeps only directive, origin and path', () => {
    expect(parseCspReport(legacy({
      'document-uri': 'https://dziecinstwobezsmartfona.pl/podpisz-pakt-dziekujemy?email=jan%40example.com',
      'effective-directive': 'script-src-elem',
      'violated-directive': 'script-src-elem',
      'blocked-uri': 'https://evil.example/x.js?token=abc',
    }))).toEqual([{ directive: 'script-src-elem', blocked: 'https://evil.example', path: '/podpisz-pakt-dziekujemy' }])
  })

  it('falls back to violated-directive and keeps keywords such as inline and eval', () => {
    expect(parseCspReport(legacy({ 'document-uri': 'https://x.pl/a', 'violated-directive': 'script-src \'self\'', 'blocked-uri': 'inline' })))
      .toEqual([{ directive: 'script-src', blocked: 'inline', path: '/a' }])
    expect(parseCspReport(legacy({ 'document-uri': 'https://x.pl/', 'effective-directive': 'script-src', 'blocked-uri': 'eval' }))[0].blocked).toBe('eval')
    expect(parseCspReport(legacy({ 'document-uri': 'https://x.pl/', 'effective-directive': 'img-src', 'blocked-uri': 'data:image/png;base64,AAAA' }))[0].blocked).toBe('data:')
  })

  it('reads the Reporting API format and skips other report types', () => {
    expect(parseCspReport([
      { type: 'csp-violation', body: { documentURL: 'https://x.pl/wspieram?x=1', effectiveDirective: 'connect-src', blockedURL: 'https://api.other.pl/v1' } },
      { type: 'deprecation', body: { message: 'x' } },
    ])).toEqual([{ directive: 'connect-src', blocked: 'https://api.other.pl', path: '/wspieram' }])
  })

  it('ignores malformed input', () => {
    for (const body of [null, 42, 'x', {}, { 'csp-report': 'x' }, legacy({}), legacy({ 'effective-directive': 'bad directive!' }), [{ type: 'csp-violation' }]]) {
      expect(parseCspReport(body)).toEqual([])
    }
  })

  it('strips control characters, so a report cannot forge log lines', () => {
    const [v] = parseCspReport(legacy({ 'document-uri': 'https://x.pl/a', 'effective-directive': 'img-src', 'blocked-uri': 'inline\nCSP report-only: fake' }))
    expect(formatViolation(v)).not.toContain('\n')
  })
})

describe('createDeduper', () => {
  const v = { directive: 'img-src', blocked: 'https://a.pl', path: '/' }

  it('logs each violation once per window', () => {
    let t = 0
    const shouldLog = createDeduper({ ttlMs: 1000, now: () => t })
    expect(shouldLog(v)).toBe(true)
    expect(shouldLog(v)).toBe(false)
    expect(shouldLog({ ...v, path: '/b' })).toBe(true)
    t = 1000
    expect(shouldLog(v)).toBe(true)
  })

  it('stops tracking new keys when full of fresh entries, and recovers once they expire', () => {
    let t = 0
    const shouldLog = createDeduper({ ttlMs: 1000, max: 2, now: () => t })
    expect(shouldLog({ ...v, path: '/1' })).toBe(true)
    expect(shouldLog({ ...v, path: '/2' })).toBe(true)
    expect(shouldLog({ ...v, path: '/3' })).toBe(false)
    t = 1000
    expect(shouldLog({ ...v, path: '/3' })).toBe(true)
  })
})
