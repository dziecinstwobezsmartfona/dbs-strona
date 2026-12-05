import { describe, expect, it, vi, afterEach } from 'vitest';
import { shuffle } from './shuffle';

describe('shuffle', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keeps the same elements', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect([...shuffle(input)].sort((a, b) => a - b)).toEqual(input);
  });

  it('does not mutate the input and returns a new array', () => {
    const input = Object.freeze(['a', 'b', 'c', 'd']);
    const out = shuffle(input);
    expect(input).toEqual(['a', 'b', 'c', 'd']);
    expect(out).not.toBe(input);
  });

  it('handles empty and single-element arrays', () => {
    expect(shuffle([])).toEqual([]);
    expect(shuffle([42])).toEqual([42]);
  });

  it('swaps with the index Math.random picks', () => {
    // random() = 0 always picks j = 0: [1,2,3] -> i=2 swap 0 -> [3,2,1] -> i=1 swap 0 -> [2,3,1]
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(shuffle([1, 2, 3])).toEqual([2, 3, 1]);
  });

  it('can produce every permutation of three elements', () => {
    const seen = new Set<string>();
    for (let n = 0; n < 2000; n++) seen.add(shuffle([1, 2, 3]).join(''));
    expect(seen.size).toBe(6);
  });
});
