import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseEnv } from './env'

const valid = {
  PAYLOAD_SECRET: 's3cr3t-payload-value',
  DATABASE_URL: 'mongodb+srv://user:dbpass-123@cluster.example.net/dbs',
  MONGODB_URI: 'mongodb://localhost:27017/dbs',
  BREVO_API_KEY: 'xkeysib-brevo-value',
  AWS_S3_BUCKET_NAME: 'bucket',
  AWS_ACCESS_KEY_ID: 'AKIA-access-value',
  AWS_SECRET_ACCESS_KEY: 'aws-secret-value',
  AWS_DEFAULT_REGION: 'auto',
  FRONTEND_URL: 'https://dziecinstwobezsmartfona.pl',
}

const errorOf = (source: Record<string, string | undefined>) => {
  try {
    parseEnv(source)
  } catch (error) {
    return (error as Error).message
  }
  throw new Error('expected parseEnv to throw')
}

describe('parseEnv', () => {
  it('accepts a complete configuration, with or without the optional endpoint', () => {
    expect(parseEnv(valid).BREVO_API_KEY).toBe(valid.BREVO_API_KEY)
    expect(parseEnv(valid).AWS_ENDPOINT_URL).toBeUndefined()
    expect(parseEnv({ ...valid, AWS_ENDPOINT_URL: 'https://storage.railway.app' }).AWS_ENDPOINT_URL)
      .toBe('https://storage.railway.app')
  })

  it('treats an empty optional value as unset', () => {
    expect(parseEnv({ ...valid, AWS_ENDPOINT_URL: '' }).AWS_ENDPOINT_URL).toBeUndefined()
  })

  it('ignores unrelated variables', () => {
    expect(parseEnv({ ...valid, HARCERZ_API_URL: 'x', PATH: '/bin' })).not.toHaveProperty('PATH')
  })

  it('names a missing or empty variable', () => {
    expect(errorOf({ ...valid, BREVO_API_KEY: undefined })).toContain('BREVO_API_KEY is missing')
    expect(errorOf({ ...valid, PAYLOAD_SECRET: '' })).toContain('PAYLOAD_SECRET is missing')
  })

  it('lists every problem at once', () => {
    const message = errorOf({})
    for (const key of Object.keys(valid)) expect(message).toContain(key)
    expect(message).not.toContain('AWS_ENDPOINT_URL')
  })

  it('rejects a non-Mongo database URL and a non-http site URL', () => {
    expect(errorOf({ ...valid, DATABASE_URL: 'postgres://x' })).toContain('DATABASE_URL must start with mongodb://')
    expect(errorOf({ ...valid, FRONTEND_URL: 'dziecinstwobezsmartfona.pl' })).toContain('FRONTEND_URL must be an http(s) URL')
    expect(errorOf({ ...valid, AWS_ENDPOINT_URL: 'ftp://x' })).toContain('AWS_ENDPOINT_URL must be an http(s) URL')
  })

  it('parses DNS_SERVERS as an optional list of IP addresses', () => {
    expect(parseEnv(valid).DNS_SERVERS).toBeUndefined()
    expect(parseEnv({ ...valid, DNS_SERVERS: '' }).DNS_SERVERS).toBeUndefined()
    expect(parseEnv({ ...valid, DNS_SERVERS: '1.1.1.1, 8.8.8.8' }).DNS_SERVERS).toEqual(['1.1.1.1', '8.8.8.8'])
    expect(parseEnv({ ...valid, DNS_SERVERS: '2606:4700:4700::1111,1.1.1.1,' }).DNS_SERVERS)
      .toEqual(['2606:4700:4700::1111', '1.1.1.1'])
  })

  it('rejects a DNS_SERVERS entry that is not an IP address, without quoting it', () => {
    const message = errorOf({ ...valid, DNS_SERVERS: '1.1.1.1,dns.google' })
    expect(message).toContain('DNS_SERVERS')
    expect(message).toContain('comma-separated list of IP addresses')
    expect(message).not.toContain('dns.google')
    expect(errorOf({ ...valid, DNS_SERVERS: ' , ' })).toContain('DNS_SERVERS')
  })

  it('keeps DATABASE_URL and MONGODB_URI independent', () => {
    const env = parseEnv({ ...valid, DATABASE_URL: 'mongodb://cms-host/cms', MONGODB_URI: 'mongodb://pact-host/pacts' })
    expect([env.DATABASE_URL, env.MONGODB_URI]).toEqual(['mongodb://cms-host/cms', 'mongodb://pact-host/pacts'])
    expect(errorOf({ ...valid, MONGODB_URI: undefined })).toContain('MONGODB_URI is missing')
  })

  it('never quotes a value in the error', () => {
    const message = errorOf({ ...valid, DATABASE_URL: 'http://user:dbpass-123@host', FRONTEND_URL: 'not a url s3cr3t', AWS_DEFAULT_REGION: undefined })
    for (const secret of ['dbpass-123', 's3cr3t', ...Object.values(valid)]) expect(message).not.toContain(secret)
  })
})

describe('getEnv', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('reads process.env once and caches the result', async () => {
    const { getEnv } = await import('./env')
    const first = getEnv()
    vi.stubEnv('BREVO_API_KEY', 'changed')
    expect(getEnv()).toBe(first)
  })

  it('throws when process.env is incomplete', async () => {
    vi.stubEnv('FRONTEND_URL', '')
    const { getEnv } = await import('./env')
    expect(() => getEnv()).toThrow('FRONTEND_URL is missing')
  })
})
