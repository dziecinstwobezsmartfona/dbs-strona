import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const setServers = vi.fn()
vi.mock('node:dns/promises', () => ({ setServers }))

const register = async () => (await import('./instrumentation')).register()

describe('instrumentation register()', () => {
  beforeEach(() => {
    vi.resetModules() // fresh getEnv() cache per test
    setServers.mockClear()
    vi.stubEnv('NEXT_RUNTIME', 'nodejs')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('leaves DNS alone when DNS_SERVERS is not set', async () => {
    await register()
    expect(setServers).not.toHaveBeenCalled()
  })

  it('applies DNS_SERVERS to the resolver when set', async () => {
    vi.stubEnv('DNS_SERVERS', '1.1.1.1, 8.8.8.8')
    await register()
    expect(setServers).toHaveBeenCalledExactlyOnceWith(['1.1.1.1', '8.8.8.8'])
  })

  it('logs the problems and exits when the configuration is invalid', async () => {
    vi.stubEnv('BREVO_API_KEY', '')
    const exit = vi.spyOn(process, 'exit').mockImplementation((() => { throw new Error('exit') }) as never)
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(register()).rejects.toThrow('exit')
    expect(exit).toHaveBeenCalledWith(1)
    expect(error.mock.calls[0][0]).toContain('BREVO_API_KEY is missing')
    expect(setServers).not.toHaveBeenCalled()
  })

  it('does nothing outside the Node.js runtime', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'edge')
    vi.stubEnv('DNS_SERVERS', '1.1.1.1')
    vi.stubEnv('BREVO_API_KEY', '')
    await register()
    expect(setServers).not.toHaveBeenCalled()
  })
})
