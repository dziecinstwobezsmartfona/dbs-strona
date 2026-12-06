import type { GlobalConfig } from 'payload';
import { revalidatePath } from 'next/cache';
import { anyone } from '@/collections/users/access/anyone';
import editor from '@/collections/users/access/editor';
import { DEFAULT_FANIMANI_WIDGET_ID, isFanimaniWidgetId } from '@/lib/fanimani';
import { digitsField, emailField, linkField, textField } from '@/lib/fieldValidation';
import { SITE_DEFAULTS } from '@/lib/siteDefaults';

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Konfiguracja strony',
  access: {
    read: anyone,
    update: editor,
  },
  fields: [
    // Unnamed tabs only group the form: the stored data stays flat, so existing values keep their place.
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Strona główna',
          fields: [
            {
              name: 'showcaseArticles',
              label: 'Artykuły na stronie głównej',
              type: 'relationship',
              relationTo: 'articles',
              hasMany: true,
              maxRows: 5,
              filterOptions: { visible: { equals: true } },
              admin: {
                description:
                  'Artykuły wyświetlane w sekcji "Odkrywaj DBS" na stronie głównej (maks. 5, pierwszy jest wyróżniony). Brakujące miejsca zostaną uzupełnione losowymi artykułami.',
              },
            },
          ],
        },
        {
          label: 'Społeczność i linki',
          fields: [
            {
              name: 'community',
              label: false,
              type: 'group',
              fields: [
                {
                  name: 'whatsappUrl',
                  label: 'Ogólnopolska społeczność DBS na WhatsAppie',
                  type: 'text',
                  defaultValue: SITE_DEFAULTS.community.whatsappUrl,
                  validate: linkField,
                  admin: { description: 'Link zaproszenia do społeczności. Używany w stopce i na stronie „Dołącz do społeczności”. Puste pole ukrywa te linki.' },
                },
                {
                  name: 'faqUrl',
                  label: 'FAQ – najczęściej zadawane pytania',
                  type: 'text',
                  defaultValue: SITE_DEFAULTS.community.faqUrl,
                  validate: linkField,
                  admin: { description: 'Używany w stopce i pod formularzem paktu. Puste pole ukrywa te linki.' },
                },
              ],
            },
          ],
        },
        {
          label: 'Organizacja',
          description: 'Dane w stopce strony. Treści prawne (polityka prywatności, regulaminy) zawierają te dane osobno i wymagają osobnej zmiany.',
          fields: [
            {
              name: 'organisation',
              label: false,
              type: 'group',
              fields: [
                { name: 'name', label: 'Nazwa', type: 'text', defaultValue: SITE_DEFAULTS.organisation.name, validate: textField },
                {
                  type: 'row',
                  fields: [
                    { name: 'krs', label: 'KRS', type: 'text', defaultValue: SITE_DEFAULTS.organisation.krs, validate: digitsField('KRS', 10) },
                    { name: 'nip', label: 'NIP', type: 'text', defaultValue: SITE_DEFAULTS.organisation.nip, validate: digitsField('NIP', 10) },
                    { name: 'regon', label: 'REGON', type: 'text', defaultValue: SITE_DEFAULTS.organisation.regon, validate: digitsField('REGON', 9, 14) },
                  ],
                },
                { name: 'addressLine1', label: 'Adres – ulica', type: 'text', defaultValue: SITE_DEFAULTS.organisation.addressLine1 },
                { name: 'addressLine2', label: 'Adres – kod i miasto', type: 'text', defaultValue: SITE_DEFAULTS.organisation.addressLine2 },
                { name: 'email', label: 'E-mail kontaktowy', type: 'text', defaultValue: SITE_DEFAULTS.organisation.email, validate: emailField },
              ],
            },
          ],
        },
        {
          label: 'Media społecznościowe',
          description: 'Ikony w stopce. Puste pole ukrywa ikonę.',
          fields: [
            {
              name: 'social',
              label: false,
              type: 'group',
              fields: [
                { name: 'instagramUrl', label: 'Instagram', type: 'text', defaultValue: SITE_DEFAULTS.social.instagramUrl, validate: linkField },
                { name: 'facebookUrl', label: 'Facebook', type: 'text', defaultValue: SITE_DEFAULTS.social.facebookUrl, validate: linkField },
              ],
            },
          ],
        },
        {
          label: 'Wyszukiwarka',
          fields: [
            {
              name: 'search',
              label: 'Wyszukiwarka',
              type: 'group',
              fields: [
                {
                  name: 'pageSize',
                  label: 'Liczba wyników ładowanych naraz',
                  type: 'number',
                  defaultValue: 10,
                  min: 1,
                  max: 50,
                  required: true,
                  admin: {
                    description: 'Tyle wyników pojawia się od razu; kolejne porcje doładowują się podczas przewijania strony.',
                  },
                },
                {
                  name: 'maxResults',
                  label: 'Maksymalna łączna liczba wyników',
                  type: 'number',
                  defaultValue: 100,
                  min: 1,
                  max: 500,
                  required: true,
                  admin: {
                    description: 'Wyszukiwarka nigdy nie pokaże więcej wyników niż ta liczba.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Darowizny',
          fields: [
            {
              name: 'donations',
              label: 'Darowizny',
              type: 'group',
              fields: [
                {
                  name: 'fanimaniWidgetId',
                  label: 'ID widżetu FaniMani',
                  type: 'text',
                  defaultValue: DEFAULT_FANIMANI_WIDGET_ID,
                  validate: (value: string | null | undefined) =>
                    !value?.trim() || isFanimaniWidgetId(value.trim()) || 'ID może zawierać tylko litery i cyfry (bez adresu i bez „.js”).',
                  admin: {
                    description:
                      'Część adresu skryptu widżetu z panelu FaniMani: https://widget2.fanimani.pl/<ID>.js – wpisz samo <ID>. Zmiana działa od razu po zapisaniu. Puste pole ukrywa formularz wpłat na stronie /wspieram.',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  hooks: {
    afterChange: [
      () => revalidatePath('/', 'layout'),
    ],
  },
};
