import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { formatNumber, toTitleCase } from './format'

// the map PactStatsTable used before (typo in WARMIŃSKO fixed): toTitleCase must give the same names
const VOIVODESHIPS: Record<string, string> = {
  DOLNOŚLĄSKIE: 'Dolnośląskie', 'KUJAWSKO-POMORSKIE': 'Kujawsko-Pomorskie', LUBELSKIE: 'Lubelskie', LUBUSKIE: 'Lubuskie',
  ŁÓDZKIE: 'Łódzkie', MAŁOPOLSKIE: 'Małopolskie', MAZOWIECKIE: 'Mazowieckie', OPOLSKIE: 'Opolskie', PODKARPACKIE: 'Podkarpackie',
  PODLASKIE: 'Podlaskie', POMORSKIE: 'Pomorskie', ŚLĄSKIE: 'Śląskie', ŚWIĘTOKRZYSKIE: 'Świętokrzyskie',
  'WARMIŃSKO-MAZURSKIE': 'Warmińsko-Mazurskie', WIELKOPOLSKIE: 'Wielkopolskie', ZACHODNIOPOMORSKIE: 'Zachodniopomorskie',
}

describe('toTitleCase', () => {
  it('gives the proper name of every voivodeship, Warmińsko-Mazurskie included (LOW-6)', () => {
    for (const [raw, pretty] of Object.entries(VOIVODESHIPS)) expect(toTitleCase(raw)).toBe(pretty)
  })

  it('covers every voivodeship in the school registry', () => {
    const rows = JSON.parse(readFileSync('data/schools-registry.json', 'utf8')).rows as string[][]
    expect([...new Set(rows.map((r) => r[2]))].sort()).toEqual(Object.keys(VOIVODESHIPS).sort())
  })

  it('capitalises each word and each hyphenated part of districts and counties', () => {
    expect(toTitleCase('warszawski zachodni')).toBe('Warszawski Zachodni')
    expect(toTitleCase('Kędzierzyn-Koźle')).toBe('Kędzierzyn-Koźle')
    expect(toTitleCase('m. st. warszawa')).toBe('M. St. Warszawa')
    expect(toTitleCase('ŁÓDŹ-WIDZEW')).toBe('Łódź-Widzew')
    expect(toTitleCase('')).toBe('')
  })
})

describe('formatNumber', () => {
  it('uses the Polish grouping', () => {
    expect(formatNumber(215)).toBe('215')
    expect(formatNumber(12345).replace(/\s/g, ' ')).toBe('12 345')
  })
})
