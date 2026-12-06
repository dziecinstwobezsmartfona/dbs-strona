/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BREVO_API_URL, BrevoError, PACT_CONFIRMATION, SENDER_NAME, sendTransactional } from './brevo'
import { getEnv } from './env'

const recipient = 'secret.parent@example.com'
const stub = (response: Response | Error) => {
  const fn = response instanceof Error ? vi.fn().mockRejectedValue(response) : vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fn)
  return fn
}
const pact = () =>
  sendTransactional({
    sender: { name: SENDER_NAME, email: PACT_CONFIRMATION.senderAddress },
    to: [{ email: recipient, name: 'Ala Kot' }],
    templateId: PACT_CONFIRMATION.templateId,
  })

afterEach(() => vi.unstubAllGlobals())

describe('sendTransactional', () => {
  it('posts to Brevo with the API key from the environment', async () => {
    const fetch = stub(Response.json({ messageId: 'm1' }, { status: 201 }))
    await expect(pact()).resolves.toEqual({ messageId: 'm1' })
    const [url, init] = fetch.mock.calls[0] as [string, any]
    expect(url).toBe(BREVO_API_URL)
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ accept: 'application/json', 'api-key': getEnv().BREVO_API_KEY, 'content-type': 'application/json' })
  })

  it('sends a template email with only the fields given', async () => {
    const fetch = stub(Response.json({ messageId: 'm1' }, { status: 201 }))
    await pact()
    expect((fetch.mock.calls[0] as any)[1].body).toBe(
      JSON.stringify({ sender: { name: 'Dzieciństwo Bez Smartfona', email: 'pakt@dziecinstwobezsmartfona.pl' }, to: [{ email: recipient, name: 'Ala Kot' }], templateId: 1 }),
    )
  })

  it('sends a content email', async () => {
    const fetch = stub(Response.json({ messageId: 'm2' }, { status: 201 }))
    await sendTransactional({ sender: { email: 'n@x.pl', name: 'N' }, to: [{ email: recipient }], bcc: [{ email: 'b@x.pl' }], subject: 'S', htmlContent: '<p>h</p>', textContent: 't' })
    expect(JSON.parse((fetch.mock.calls[0] as any)[1].body)).toEqual({ sender: { email: 'n@x.pl', name: 'N' }, to: [{ email: recipient }], bcc: [{ email: 'b@x.pl' }], subject: 'S', htmlContent: '<p>h</p>', textContent: 't' })
  })

  it('throws BrevoError with status and code, never the body', async () => {
    stub(Response.json({ code: 'invalid_parameter', message: `${recipient} is not valid` }, { status: 400 }))
    const error = (await pact().catch((e: unknown) => e)) as BrevoError
    expect(error).toBeInstanceOf(BrevoError)
    expect(error).toMatchObject({ status: 400, code: 'invalid_parameter', message: 'Brevo API error 400: invalid_parameter' })
    expect(JSON.stringify({ ...error, message: error.message, stack: error.stack })).not.toContain(recipient)
  })

  it('uses "unknown" for a body without a code', async () => {
    stub(new Response(`<html>${recipient}</html>`, { status: 502 }))
    await expect(pact()).rejects.toMatchObject({ status: 502, code: 'unknown' })
  })

  it('passes network errors through', async () => {
    const network = new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } })
    stub(network)
    await expect(pact()).rejects.toBe(network)
  })
})
