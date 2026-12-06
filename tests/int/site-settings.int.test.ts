/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { MongoMemoryServer } from 'mongodb-memory-server'
import { buildConfig, getPayload, type Payload } from 'payload'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { Users } from '@/collections/users/config'
import { Articles } from '@/collections/Articles'
import { Media } from '@/collections/Media'
import { SearchIndex } from '@/collections/SearchIndex'
import { SiteSettings } from '@/globals/SiteSettings'
import { SITE_DEFAULTS } from '@/lib/siteDefaults'

let mongod: MongoMemoryServer
let payload: Payload
const u: Record<string, any> = {}
const as = (role: string) => ({ overrideAccess: false, user: u[role] }) as any
const read = () => payload.findGlobal({ slug: 'site-settings', depth: 0 })
const globalsCollection = () => (payload.db as any).connection.db.collection('globals')

beforeAll(async () => {
  mongod = await MongoMemoryServer.create()
  payload = await getPayload({
    config: await buildConfig({
      admin: { user: Users.slug },
      collections: [Users, Media, Articles, SearchIndex],
      globals: [SiteSettings],
      editor: lexicalEditor(),
      secret: 'test-secret',
      db: mongooseAdapter({ url: mongod.getUri('dbs-settings-test') }),
      typescript: { autoGenerate: false },
    }),
  })
  for (const role of ['editor', 'viewer']) {
    u[role] = await payload.create({ collection: 'users', data: { email: `${role}@t.pl`, password: 'pass1234!', roles: [role] as any }, overrideAccess: true })
  }
})

afterAll(async () => {
  await payload?.db?.destroy?.()
  await mongod?.stop()
})

describe('SiteSettings defaults (MED-9)', () => {
  it('a settings document saved before these fields existed reads back with the old hard-coded values', async () => {
    // what production has today: only the older fields
    await globalsCollection().insertOne({ globalType: 'site-settings', search: { pageSize: 7, maxResults: 70 }, showcaseArticles: [], createdAt: new Date(), updatedAt: new Date() })
    const s = await read()
    expect(s.search?.pageSize).toBe(7) // existing value untouched
    expect(s.community).toEqual(SITE_DEFAULTS.community)
    expect(s.organisation).toEqual(SITE_DEFAULTS.organisation)
    expect(s.social).toEqual(SITE_DEFAULTS.social)
  })
})

describe('editing SiteSettings', () => {
  it('an editor can save valid values, stored flat next to the existing ones', async () => {
    await payload.updateGlobal({
      slug: 'site-settings',
      data: { community: { whatsappUrl: 'https://chat.whatsapp.com/NEW', faqUrl: '/faq' }, organisation: { ...SITE_DEFAULTS.organisation, regon: '54532805200000' } },
      ...as('editor'),
    })
    const s = await read()
    expect(s.community?.whatsappUrl).toBe('https://chat.whatsapp.com/NEW')
    expect(s.community?.faqUrl).toBe('/faq')
    expect(s.search?.pageSize).toBe(7)
    const raw = await globalsCollection().findOne({ globalType: 'site-settings' })
    expect(Object.keys(raw)).toEqual(expect.arrayContaining(['community', 'organisation', 'social', 'search', 'showcaseArticles']))
  })

  it('rejects a script link, a bad email and a 9-digit NIP', async () => {
    for (const data of [
      { social: { instagramUrl: 'javascript:alert(1)' } },
      { community: { faqUrl: 'http://insecure.example' } },
      { organisation: { ...SITE_DEFAULTS.organisation, email: 'kontakt@' } },
      { organisation: { ...SITE_DEFAULTS.organisation, nip: '701130098' } },
    ]) {
      await expect(payload.updateGlobal({ slug: 'site-settings', data, ...as('editor') }), JSON.stringify(data)).rejects.toMatchObject({ status: 400 })
    }
    expect((await read()).social?.instagramUrl).toBe(SITE_DEFAULTS.social.instagramUrl)
  })

  it('a viewer cannot save', async () => {
    await expect(payload.updateGlobal({ slug: 'site-settings', data: { community: { faqUrl: '/x' } }, ...as('viewer') })).rejects.toMatchObject({ status: 403 })
  })
})
