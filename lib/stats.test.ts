import { vi } from 'vitest';
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
import { describe, expect, it } from 'vitest';
import { drillDownLevel, pactFilter, statsQuery } from './stats';

const q = (s: string) => new URLSearchParams(s);

describe('pactFilter', () => {
  it('returns an empty filter without parameters', () => {
    expect(pactFilter(q(''))).toEqual({});
  });

  it('maps one parameter to its pact field', () => {
    expect(pactFilter(q('voivodship=ŚLĄSKIE'))).toEqual({ schoolVoivodship: 'ŚLĄSKIE' });
    expect(pactFilter(q('county=Bytom'))).toEqual({ schoolCounty: 'Bytom' });
  });

  it('maps all three parameters', () => {
    expect(pactFilter(q('voivodship=ŚLĄSKIE&district=Katowice&county=Katowice'))).toEqual({
      schoolVoivodship: 'ŚLĄSKIE',
      schoolDistrict: 'Katowice',
      schoolCounty: 'Katowice',
    });
  });

  it('ignores empty values and unknown parameters', () => {
    expect(pactFilter(q('voivodship=&district=Katowice&county=&schoolId=1'))).toEqual({ schoolDistrict: 'Katowice' });
  });
});

describe('statsQuery', () => {
  it('reads the three parameters, in a fixed order, from URLSearchParams or page searchParams', () => {
    expect(statsQuery(q('county=Bytom&voivodship=ŚLĄSKIE&x=1'))).toEqual({ voivodship: 'ŚLĄSKIE', county: 'Bytom' })
    expect(Object.keys(statsQuery({ county: 'C', district: 'D', voivodship: 'V' }))).toEqual(['voivodship', 'district', 'county'])
  })
  it('takes the first of a repeated parameter and drops empty values', () => {
    expect(statsQuery({ voivodship: ['A', 'B'], district: '', county: undefined })).toEqual({ voivodship: 'A' })
    expect(statsQuery(q('voivodship=A&voivodship=B'))).toEqual({ voivodship: 'A' })
  })
  it('keeps names with & and # intact', () => {
    expect(statsQuery(q(new URLSearchParams({ district: 'A & B #1' }).toString()))).toEqual({ district: 'A & B #1' })
  })
})

describe('drillDownLevel', () => {
  it('counts the leading parameters only', () => {
    expect(drillDownLevel({})).toBe(0)
    expect(drillDownLevel({ voivodship: 'V' })).toBe(1)
    expect(drillDownLevel({ voivodship: 'V', district: 'D' })).toBe(2)
    expect(drillDownLevel({ voivodship: 'V', district: 'D', county: 'C' })).toBe(3)
    // as before: without a voivodship the table lists voivodships (the other parameters still filter)
    expect(drillDownLevel({ district: 'D', county: 'C' })).toBe(0)
    expect(drillDownLevel({ voivodship: 'V', county: 'C' })).toBe(1)
  })
})
