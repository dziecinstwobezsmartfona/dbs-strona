/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { SiteSettings } from './SiteSettings'
import { SITE_DEFAULTS } from '@/lib/siteDefaults'
import { digitsField, emailField, isSafeLink, linkField } from '@/lib/fieldValidation'

// flatten tabs/rows/groups into "group.field" -> field config
function walk(fields: any[], prefix = '', out: Record<string, any> = {}) {
  for (const f of fields) {
    if (f.type === 'tabs') for (const t of f.tabs) walk(t.fields, t.name ? `${prefix}${t.name}.` : prefix, out)
    else if (f.type === 'row') walk(f.fields, prefix, out)
    else if (f.type === 'group') { out[prefix + f.name] = f; walk(f.fields, `${prefix}${f.name}.`, out) }
    else out[prefix + f.name] = f
  }
  return out
}
const fields = walk(SiteSettings.fields as any[])

describe('SiteSettings layout', () => {
  it('keeps the existing values where they were stored (unnamed tabs)', () => {
    for (const key of ['showcaseArticles', 'search.pageSize', 'search.maxResults', 'donations.fanimaniWidgetId']) {
      expect(fields[key]).toBeDefined()
    }
    const tabs = (SiteSettings.fields as any[]).find((f) => f.type === 'tabs').tabs
    expect(tabs.every((t: any) => !t.name)).toBe(true)
  })

  it('defaults every new field to the value that was hard-coded in the pages', () => {
    for (const [group, values] of Object.entries(SITE_DEFAULTS)) {
      for (const [name, value] of Object.entries(values)) {
        expect(fields[`${group}.${name}`]?.defaultValue, `${group}.${name}`).toBe(value)
      }
    }
  })

  it('uses only defaults that pass their own validation', () => {
    for (const [key, f] of Object.entries(fields)) {
      if (typeof f.validate === 'function' && f.defaultValue !== undefined && f.type === 'text') {
        expect(f.validate(f.defaultValue, {}), key).toBe(true)
      }
    }
    for (const url of [...Object.values(SITE_DEFAULTS.community), ...Object.values(SITE_DEFAULTS.social)]) expect(isSafeLink(url)).toBe(true)
  })

  it('validates links, email and registry numbers', () => {
    for (const key of ['community.whatsappUrl', 'community.faqUrl', 'social.instagramUrl', 'social.facebookUrl']) expect(fields[key].validate).toBe(linkField)
    expect(fields['organisation.email'].validate).toBe(emailField)
    expect(fields['organisation.krs'].validate('123')).toMatch(/KRS/)
    expect(fields['organisation.nip'].validate('123')).toMatch(/NIP/)
    expect(fields['organisation.regon'].validate('123')).toMatch(/REGON/)
    expect(typeof digitsField).toBe('function')
  })
})
