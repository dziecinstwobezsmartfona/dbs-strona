import { describe, expect, it, vi } from 'vitest'

describe('CSP-safe Zod setup', () => {
  it('turns on jitless as soon as a form schema module is loaded', async () => {
    vi.resetModules()
    const { z } = await import('zod')
    z.config({ jitless: false })
    await import('./newsletter') // pulls in ./pact and ./zod
    expect(z.config().jitless).toBe(true)
  })

  it('never calls new Function while validating a form', async () => {
    const spy = vi.spyOn(globalThis, 'Function')
    const { newsletterSubscriptionSchema } = await import('./newsletter')
    expect(newsletterSubscriptionSchema.safeParse({ fullName: 'Jan Kowalski', email: 'jan@example.com' }).success).toBe(true)
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })
})
