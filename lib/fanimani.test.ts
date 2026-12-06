import { describe, expect, it } from 'vitest'
import type { Field, TextField } from 'payload'
import { DEFAULT_FANIMANI_WIDGET_ID, fanimaniWidgetUrl } from './fanimani'
import { SiteSettings } from '@/globals/SiteSettings'

describe('fanimaniWidgetUrl', () => {
  it('builds the script URL on the fixed host', () => {
    expect(fanimaniWidgetUrl('GxCmocpavo4VCruB5iScHU')).toBe('https://widget2.fanimani.pl/GxCmocpavo4VCruB5iScHU.js')
    expect(fanimaniWidgetUrl('  Abc123  ')).toBe('https://widget2.fanimani.pl/Abc123.js')
  })

  it('returns null for an empty value, so no widget is shown', () => {
    for (const id of [undefined, null, '', '   ']) expect(fanimaniWidgetUrl(id)).toBeNull()
  })

  it('rejects anything that is not a bare ID', () => {
    for (const id of [
      'https://evil.example/x.js',
      'GxCmocpavo4VCruB5iScHU.js',
      '../../evil',
      'abc?x=1',
      'abc def',
      '<script>',
      'a'.repeat(65),
    ]) expect(fanimaniWidgetUrl(id)).toBeNull()
  })
})

describe('SiteSettings → donations.fanimaniWidgetId', () => {
  // the group sits inside an (unnamed) tab since MED-9
  const tabs = (SiteSettings.fields.find((f) => f.type === 'tabs') as { tabs: { fields: Field[] }[] }).tabs
  const group = tabs.flatMap((t) => t.fields).find((f) => 'name' in f && f.name === 'donations') as Field & { fields: Field[] }
  const field = group.fields.find((f) => 'name' in f && f.name === 'fanimaniWidgetId') as TextField
  const validate = (value: string | null | undefined) =>
    (field.validate as unknown as (v: string | null | undefined) => true | string)(value)

  it('defaults to the current organisation widget', () => {
    expect(field.defaultValue).toBe(DEFAULT_FANIMANI_WIDGET_ID)
    expect(fanimaniWidgetUrl(DEFAULT_FANIMANI_WIDGET_ID)).not.toBeNull()
  })

  it('accepts a bare ID or an empty value', () => {
    expect(validate('NewFoundationId123')).toBe(true)
    expect(validate('')).toBe(true)
    expect(validate(null)).toBe(true)
  })

  it('rejects a full URL with an explanation for the editor', () => {
    expect(validate('https://widget2.fanimani.pl/NewFoundationId123.js')).toMatch(/tylko litery i cyfry/)
  })
})
