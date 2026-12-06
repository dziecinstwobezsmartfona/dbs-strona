import { describe, expect, it } from 'vitest'
import { digitsField, emailField, isSafeLink, linkField, textField } from './fieldValidation'

describe('isSafeLink / linkField', () => {
  it('accepts https addresses and paths on this site', () => {
    for (const v of ['https://chat.whatsapp.com/KKSz0wyUNaGJQD50908mGz?mode=r_c&source_surface=23', 'https://drive.google.com/file/d/x/view?usp=sharing', '/kodeks-postepowania', '/', '  https://x.pl  ']) {
      expect(isSafeLink(v)).toBe(true)
    }
  })
  it('rejects scripts, plain http, protocol-relative and junk', () => {
    for (const v of ['javascript:alert(1)', 'JavaScript:alert(1)', 'data:text/html,x', 'http://x.pl', '//evil.example', 'www.x.pl', 'mailto:a@b.pl', 'https://x.pl/a b', 'kontakt']) {
      expect(isSafeLink(v)).toBe(false)
    }
  })
  it('allows an empty value (hides the link) and explains a bad one', () => {
    expect(linkField('')).toBe(true)
    expect(linkField(null)).toBe(true)
    expect(linkField('javascript:alert(1)')).toMatch(/https:\/\//)
  })
})

describe('emailField, textField', () => {
  it('requires a valid email', () => {
    expect(emailField('kontakt@dziecinstwobezsmartfona.pl')).toBe(true)
    expect(emailField('')).toBe('To pole jest wymagane.')
    expect(emailField('kontakt@')).toMatch(/e-mail/)
    expect(emailField('a b@c.pl')).toMatch(/e-mail/)
  })
  it('requires text', () => {
    expect(textField('Fundacja')).toBe(true)
    expect(textField('   ')).toBe('To pole jest wymagane.')
  })
})

describe('digitsField', () => {
  const krs = digitsField('KRS', 10)
  const regon = digitsField('REGON', 9, 14)
  it('accepts the right number of digits, or empty', () => {
    expect(krs('0001256605')).toBe(true)
    expect(regon('545328052')).toBe(true)
    expect(regon('54532805200000')).toBe(true)
    expect(krs('')).toBe(true)
  })
  it('rejects wrong lengths and non-digits', () => {
    expect(krs('123456789')).toBe('KRS: same cyfry, długość 10.')
    expect(krs('701-130-09-85')).toMatch(/same cyfry/)
    expect(regon('5453280521')).toBe('REGON: same cyfry, długość 9 lub 14.')
  })
})
