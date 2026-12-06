import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { NextRequest } from 'next/server'
import type { IPact } from '@/lib/models/Pact'

// revalidateTag needs a running Next server: a spy, asserted below
const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }))
vi.mock('next/cache', () => ({ revalidateTag, unstable_cache: (fn: unknown) => fn }))

let mongod: MongoMemoryServer
let paktyPOST: (r: NextRequest) => Promise<Response>
let Pact: typeof import('@/lib/models/Pact').default
let RateLimit: typeof import('@/lib/models/RateLimit').default
let mongoose: typeof import('mongoose').default

let n = 0
const post = (body: unknown) =>
  paktyPOST(new NextRequest('http://localhost/api/pakty', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.1.0.${++n % 250}` },
  }))

const person = { firstName: 'Ala', lastName: 'Kot', numberOfChildren: 1, gdpr_consent: true }
let emailN = 0
const email = () => `p${++emailN}@example.com`

beforeAll(async () => {
  mongod = await MongoMemoryServer.create()
  process.env.MONGODB_URI = mongod.getUri('pakty-test')
  mongoose = (await import('mongoose')).default
  paktyPOST = (await import('@/app/(app)/api/pakty/route')).POST
  Pact = (await import('@/lib/models/Pact')).default
  RateLimit = (await import('@/lib/models/RateLimit')).default
  await (await import('@/lib/mongodb')).default()
  await Pact.init() // build the indexes before the concurrency tests rely on them
})

afterAll(async () => {
  await mongoose?.disconnect()
  await mongod?.stop()
})

beforeEach(async () => {
  await Pact.deleteMany({})
  await RateLimit.deleteMany({})
})

beforeEach(() => {
  // the Brevo key is always configured now, so never let the route reach the real API
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ messageId: 'm1' }, { status: 201 })))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('POST /api/pakty school validation', () => {
  it('stores registry values and ignores a fake name/region sent by the client', async () => {
    const res = await post({ ...person, email: email(), schoolId: '22477', schoolName: 'FAKE', schoolVoivodship: 'FAKE', voivodship: 'FAKE', district: 'FAKE', county: 'FAKE' })
    expect(res.status).toBe(200)
    const doc = await Pact.findOne({}).orFail().lean<IPact>()
    expect(doc.schoolId).toBe('22477')
    expect(doc.schoolName).toContain('ABOR')
    expect(doc.schoolVoivodship).toBe('DOLNOŚLĄSKIE')
    expect(doc.schoolDistrict).toBe('Wrocław')
    expect(doc.schoolCounty).toBe('Wrocław-Krzyki')
  })

  it('rejects an unknown school id and stores nothing', async () => {
    const res = await post({ ...person, email: email(), schoolId: '999999999' })
    expect(res.status).toBe(400)
    expect(await Pact.countDocuments({})).toBe(0)
  })

  it('accepts "no school yet" with an existing region', async () => {
    const res = await post({ ...person, email: email(), schoolId: '0', voivodship: 'DOLNOŚLĄSKIE', district: 'Wrocław', county: 'Wrocław-Krzyki' })
    expect(res.status).toBe(200)
    const doc = await Pact.findOne({}).orFail().lean<IPact>()
    expect(doc.schoolId).toBe('0')
    expect(doc.schoolName).toBe('Moje dzieci nie chodzą jeszcze do szkoły')
    expect(doc.schoolCounty).toBe('Wrocław-Krzyki')
  })

  it('rejects "no school yet" with an unknown or missing region', async () => {
    expect((await post({ ...person, email: email(), schoolId: '0', voivodship: 'DOLNOŚLĄSKIE', district: 'Wrocław', county: 'Nowhere' })).status).toBe(400)
    expect((await post({ ...person, email: email(), schoolId: '0' })).status).toBe(400)
    expect(await Pact.countDocuments({})).toBe(0)
  })

  it('still accepts the legacy payload shape that includes a valid schoolId', async () => {
    const res = await post({ ...person, email: email(), schoolId: '22477', schoolVoivodship: 'x', schoolDistrict: 'x', schoolCounty: 'x', schoolName: 'x' })
    expect(res.status).toBe(200)
  })

  it('does not store the same email and school twice', async () => {
    const e = email()
    expect((await post({ ...person, email: e, schoolId: '22477' })).status).toBe(200)
    expect((await post({ ...person, email: e, schoolId: '22477' })).status).toBe(200)
    expect(await Pact.countDocuments({})).toBe(1)
  })
})

describe('POST /api/pakty concurrent duplicates (MED-3)', () => {
  it('has a unique index on email + schoolId', async () => {
    const indexes = await Pact.collection.indexes()
    const idx = indexes.find((i) => JSON.stringify(i.key) === JSON.stringify({ email: 1, schoolId: 1 }))
    expect(idx?.unique).toBe(true)
  })

  it('stores one pact and sends one email for simultaneous identical requests', async () => {
    const brevo = vi.fn(async () => new Response('{}', { status: 201 }))
    vi.stubGlobal('fetch', brevo)
    const e = email()
    // 3 = the per-email rate limit, so every request gets past it and reaches the insert
    const responses = await Promise.all([1, 2, 3].map(() => post({ ...person, email: e, schoolId: '22477' })))
    expect(responses.map((r) => r.status)).toEqual([200, 200, 200])
    expect(await Pact.countDocuments({ email: e })).toBe(1)
    expect(brevo).toHaveBeenCalledTimes(1)
  })

  it('treats a different email case as the same parent', async () => {
    const e = email()
    expect((await post({ ...person, email: e, schoolId: '22477' })).status).toBe(200)
    expect((await post({ ...person, email: e.toUpperCase(), schoolId: '22477' })).status).toBe(200)
    expect(await Pact.countDocuments({ email: e })).toBe(1)
  })

  it('still stores pacts for the same email at different schools', async () => {
    const e = email()
    expect((await post({ ...person, email: e, schoolId: '22477' })).status).toBe(200)
    expect((await post({ ...person, email: e, schoolId: '0', voivodship: 'DOLNOŚLĄSKIE', district: 'Wrocław', county: 'Wrocław-Krzyki' })).status).toBe(200)
    expect(await Pact.countDocuments({ email: e })).toBe(2)
  })
})

describe('POST /api/pakty refreshes the statistics (MED-11)', () => {
  beforeEach(() => revalidateTag.mockClear())

  it('marks the pact statistics stale after a new pact, for the very next request', async () => {
    expect((await post({ ...person, email: email(), schoolId: '22477' })).status).toBe(200)
    expect(revalidateTag).toHaveBeenCalledExactlyOnceWith('pact-stats', { expire: 0 })
  })

  it('does not refresh for a rejected or duplicate signing', async () => {
    const address = email()
    await post({ ...person, email: address, schoolId: '22477' })
    revalidateTag.mockClear()
    await post({ ...person, email: address, schoolId: '22477' }) // duplicate: same answer, nothing new
    await post({ ...person, email: email(), schoolId: 'not-a-school' })
    expect(revalidateTag).not.toHaveBeenCalled()
  })

  it('still answers success when the refresh fails (the pact is saved)', async () => {
    revalidateTag.mockImplementationOnce(() => { throw new Error('no store') })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect((await post({ ...person, email: email(), schoolId: '22477' })).status).toBe(200)
    expect(await Pact.countDocuments()).toBe(1)
    expect(warn).toHaveBeenCalledWith('Could not refresh pact statistics:', expect.objectContaining({ name: 'Error' }))
    warn.mockRestore()
  })
})
