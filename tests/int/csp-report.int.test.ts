import { afterEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from '@/app/(app)/api/csp-report/route'

const send = (body: string, contentType = 'application/csp-report') =>
  POST(new NextRequest('http://localhost/api/csp-report', { method: 'POST', body, headers: { 'content-type': contentType } }))

const report = (path: string) => JSON.stringify({
  'csp-report': { 'document-uri': `https://x.pl${path}?email=a%40b.pl`, 'effective-directive': 'script-src-elem', 'blocked-uri': 'https://evil.example/x.js' },
})

afterEach(() => vi.restoreAllMocks())

describe('POST /api/csp-report', () => {
  it('logs a violation once, without the query string, and answers 204', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect((await send(report('/once'))).status).toBe(204)
    expect((await send(report('/once'))).status).toBe(204)
    expect(warn).toHaveBeenCalledExactlyOnceWith('CSP report-only: script-src-elem blocked https://evil.example on /once')
  })

  it('answers 204 and logs nothing for junk, oversized or empty bodies', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (const body of ['not json', '', '{}', JSON.stringify({ 'csp-report': { pad: 'x'.repeat(20_000) } })]) {
      expect((await send(body)).status).toBe(204)
    }
    expect(warn).not.toHaveBeenCalled()
  })

  it('accepts the Reporting API format', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const body = JSON.stringify([{ type: 'csp-violation', body: { documentURL: 'https://x.pl/api-format', effectiveDirective: 'img-src', blockedURL: 'https://img.other.pl/a.png' } }])
    expect((await send(body, 'application/reports+json')).status).toBe(204)
    expect(warn).toHaveBeenCalledExactlyOnceWith('CSP report-only: img-src blocked https://img.other.pl on /api-format')
  })
})
