import { describe, expect, it } from 'vitest';
import { pactFilter } from './stats';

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
