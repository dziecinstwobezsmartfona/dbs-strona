import { describe, expect, it } from 'vitest'
import { isDuplicateKeyError } from './mongoErrors'

const dup = (keyPattern?: Record<string, number>) => ({ code: 11000, keyPattern })

describe('isDuplicateKeyError', () => {
  it('detects E11000 without a key filter', () => {
    expect(isDuplicateKeyError(dup({ email: 1 }))).toBe(true)
    expect(isDuplicateKeyError(dup())).toBe(true)
  })
  it('is false for other errors and non-objects', () => {
    expect(isDuplicateKeyError({ code: 121 })).toBe(false)
    expect(isDuplicateKeyError(new Error('boom'))).toBe(false)
    expect(isDuplicateKeyError(null)).toBe(false)
    expect(isDuplicateKeyError(undefined)).toBe(false)
  })
  it('with keys, matches only the exact index fields, in any order', () => {
    expect(isDuplicateKeyError(dup({ email: 1, schoolId: 1 }), ['email', 'schoolId'])).toBe(true)
    expect(isDuplicateKeyError(dup({ schoolId: 1, email: 1 }), ['email', 'schoolId'])).toBe(true)
    expect(isDuplicateKeyError(dup({ lastName: 1 }), ['email', 'schoolId'])).toBe(false)
    expect(isDuplicateKeyError(dup({ email: 1 }), ['email', 'schoolId'])).toBe(false)
    expect(isDuplicateKeyError(dup({ email: 1, schoolId: 1, x: 1 }), ['email', 'schoolId'])).toBe(false)
    expect(isDuplicateKeyError(dup(), ['email', 'schoolId'])).toBe(false)
  })
})
