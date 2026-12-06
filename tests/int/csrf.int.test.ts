/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { MongoMemoryServer } from 'mongodb-memory-server'
import { buildConfig, getPayload, type Payload } from 'payload'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { Users } from '@/collections/users/config'

const SITE = 'http://localhost:3000' // FRONTEND_URL in vitest.config.ts
let mongod: MongoMemoryServer
let payload: Payload
let cookie: string
let realConfig: Awaited<typeof import('@/payload.config').default>

beforeAll(async () => {
  realConfig = await (await import('@/payload.config')).default
  mongod = await MongoMemoryServer.create()
  payload = await getPayload({
    config: await buildConfig({
      admin: { user: Users.slug },
      collections: [Users],
      editor: lexicalEditor(),
      secret: 'test-secret',
      csrf: realConfig.csrf, // the same allowlist as the real config
      db: mongooseAdapter({ url: mongod.getUri('dbs-csrf-test') }),
      typescript: { autoGenerate: false },
    }),
  })
  await payload.create({
    collection: 'users',
    data: { email: 'editor@test.pl', password: 'pass1234!', roles: ['editor'] as any },
    overrideAccess: true,
  })
  const { token } = await payload.login({ collection: 'users', data: { email: 'editor@test.pl', password: 'pass1234!' } })
  cookie = `${payload.config.cookiePrefix}-token=${token}`
})

afterAll(async () => {
  await payload?.db?.destroy?.()
  await mongod?.stop()
})

const userFor = async (extra: Record<string, string>) =>
  (await payload.auth({ headers: new Headers({ cookie, ...extra }) })).user

describe('payload.config.ts origins (MED-7)', () => {
  it('allows the login cookie only from the FRONTEND_URL origin', () => {
    expect(realConfig.csrf).toEqual([SITE])
  })

  it('leaves serverURL unset (relative media URLs) and CORS closed', () => {
    expect(realConfig.serverURL).toBe('')
    expect(realConfig.cors).toEqual([])
  })
})

describe('login cookie and request origin', () => {
  it('is honoured from the site itself', async () => {
    expect((await userFor({ origin: SITE }))?.email).toBe('editor@test.pl')
  })

  it('is ignored from another site', async () => {
    expect(await userFor({ origin: 'https://evil.example' })).toBeNull()
    expect(await userFor({ origin: 'https://www.dziecinstwobezsmartfona.pl' })).toBeNull()
  })

  it('without an Origin header, follows Sec-Fetch-Site', async () => {
    expect((await userFor({ 'sec-fetch-site': 'same-origin' }))?.email).toBe('editor@test.pl')
    expect((await userFor({ 'sec-fetch-site': 'none' }))?.email).toBe('editor@test.pl')
    expect(await userFor({ 'sec-fetch-site': 'cross-site' })).toBeNull()
  })
})
