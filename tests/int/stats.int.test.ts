import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { MongoMemoryServer } from 'mongodb-memory-server'

// unstable_cache needs a running Next server; caching itself is checked against `next start`
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: vi.fn() }))

import type { BreakdownRow, PactStats, StatsQuery } from '@/lib/stats'

let mongod: MongoMemoryServer
let mongoose: typeof import('mongoose').default
let getPactStats: (q: StatsQuery) => Promise<PactStats>
let GET: (r: Request) => Promise<Response>

const pact = (email: string, children: number, schoolId: string, v: string | null, d: string | null, c: string | null, schoolName = `Szkoła ${schoolId}`) => ({
  firstName: 'A', lastName: 'B', email, numberOfChildren: children, gdpr_consent: true,
  schoolId, schoolName, schoolVoivodship: v, schoolDistrict: d, schoolCounty: c,
})

beforeAll(async () => {
  mongod = await MongoMemoryServer.create()
  process.env.MONGODB_URI = mongod.getUri('stats-test')
  mongoose = (await import('mongoose')).default
  ;({ getPactStats } = await import('@/lib/stats'))
  ;({ GET } = await import('@/app/(app)/api/statystyki/route'))
  const Pact = (await import('@/lib/models/Pact')).default
  await (await import('@/lib/mongodb')).default()
  await Pact.insertMany([
    // one parent, two schools: 2 + 1 children, counted once as a parent
    pact('p1@x.pl', 2, '1', 'ŚLĄSKIE', 'Katowice', 'Katowice'),
    pact('p1@x.pl', 1, '2', 'ŚLĄSKIE', 'Katowice', 'Katowice'),
    pact('p2@x.pl', 3, '3', 'ŚLĄSKIE', 'Bytom', 'Bytom'),
    pact('p3@x.pl', 3, '4', 'OPOLSKIE', 'Opole', 'Opole'),
    // tie with OPOLSKIE at the top level after MAZOWIECKIE's 3: order must not depend on insertion
    pact('p4@x.pl', 3, '5', 'MAZOWIECKIE', 'Warszawa', 'Warszawa', 'A & B #1'),
    // "children not at school yet" (the parent still picks a county): a pact and a parent, not a school
    pact('p5@x.pl', 1, '0', 'ŚLĄSKIE', 'Bytom', 'Bytom', 'Moje dzieci nie chodzą jeszcze do szkoły'),
  ])
})

afterAll(async () => {
  await mongoose?.disconnect()
  await mongod?.stop()
})

const rows = (s: PactStats) => s.breakdown.map((r) => [r.schoolVoivodship, r.schoolDistrict, r.schoolCounty, r.schoolName, r.numberOfChildren])

describe('getPactStats', () => {
  it('totals for Poland: parents are distinct emails, children one per pact, schools without "no school"', async () => {
    const s = await getPactStats({})
    expect(s).toMatchObject({ numberOfParents: 5, numberOfChildren: 13, numberOfSchools: 5 })
  })

  it('lists voivodships, ties ordered by name', async () => {
    expect(rows(await getPactStats({}))).toEqual([
      ['ŚLĄSKIE', null, null, null, 7],
      ['MAZOWIECKIE', null, null, null, 3],
      ['OPOLSKIE', null, null, null, 3],
    ])
  })

  it('drills down to districts, counties and schools, carrying the levels above', async () => {
    const v = await getPactStats({ voivodship: 'ŚLĄSKIE' })
    expect(v).toMatchObject({ numberOfParents: 3, numberOfChildren: 7, numberOfSchools: 3 })
    expect(rows(v)).toEqual([['ŚLĄSKIE', 'Bytom', null, null, 4], ['ŚLĄSKIE', 'Katowice', null, null, 3]])
    expect(rows(await getPactStats({ voivodship: 'ŚLĄSKIE', district: 'Katowice' }))).toEqual([['ŚLĄSKIE', 'Katowice', 'Katowice', null, 3]])
    expect(rows(await getPactStats({ voivodship: 'ŚLĄSKIE', district: 'Katowice', county: 'Katowice' }))).toEqual([
      ['ŚLĄSKIE', 'Katowice', 'Katowice', 'Szkoła 1', 2],
      ['ŚLĄSKIE', 'Katowice', 'Katowice', 'Szkoła 2', 1],
    ])
    expect(rows(await getPactStats({ voivodship: 'ŚLĄSKIE', district: 'Bytom', county: 'Bytom' }))).toEqual([
      ['ŚLĄSKIE', 'Bytom', 'Bytom', 'Szkoła 3', 3],
      ['ŚLĄSKIE', 'Bytom', 'Bytom', 'Moje dzieci nie chodzą jeszcze do szkoły', 1],
    ])
  })

  it('returns zeros and no rows for an unknown region', async () => {
    expect(await getPactStats({ voivodship: 'NIEMA' })).toEqual({ numberOfParents: 0, numberOfChildren: 0, numberOfSchools: 0, breakdown: [] })
  })

  it('gives the same order on every call', async () => {
    const first = JSON.stringify(await getPactStats({}))
    for (let i = 0; i < 5; i++) expect(JSON.stringify(await getPactStats({}))).toBe(first)
  })
})

describe('GET /api/statystyki', () => {
  const get = async (query: string) => GET(new Request(`http://localhost/api/statystyki${query}`))

  it('answers totals and breakdown in one response', async () => {
    const res = await get('?voivodship=MAZOWIECKIE&district=Warszawa&county=Warszawa')
    expect(res.status).toBe(200)
    const body = (await res.json()) as PactStats
    expect(body).toMatchObject({ numberOfParents: 1, numberOfChildren: 3, numberOfSchools: 1 })
    expect(body.breakdown.map((r: BreakdownRow) => r.schoolName)).toEqual(['A & B #1'])
  })

  it('treats operator-looking parameters as plain names', async () => {
    for (const q of ['?voivodship[$ne]=x', '?voivodship=%7B%22%24ne%22%3A%22x%22%7D', '?voivodship=.*']) {
      const body = await (await get(q)).json()
      expect(body.numberOfChildren, q).toBe(q.includes('[$ne]') ? 13 : 0)
    }
  })

  it('answers 500 without details when the database fails', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const Pact = (await import('@/lib/models/Pact')).default
    const agg = vi.spyOn(Pact, 'aggregate').mockRejectedValueOnce(new Error('db down for p1@x.pl'))
    const res = await get('')
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ message: 'Błąd podczas pobierania statystyk' })
    expect(JSON.stringify(spy.mock.calls)).not.toContain('p1@x.pl')
    agg.mockRestore(); spy.mockRestore()
  })
})
