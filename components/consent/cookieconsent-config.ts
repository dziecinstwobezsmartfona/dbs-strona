import type { CookieConsentConfig } from 'vanilla-cookieconsent'
import { servicesFor } from './services'

const POLITYKA = '/polityka-prywatnosci' // zmień, jeśli Twoja polityka ma inny adres

export const cookieConsentConfig: CookieConsentConfig = {
  // Zgoda ważna 6 miesięcy, potem baner pokaże się ponownie.
  cookie: { name: 'cc_cookie', expiresAfterDays: 182 },

  // Zwiększ tę liczbę, gdy dodasz nową kategorię (np. analitykę) –
  // wszyscy zobaczą baner ponownie i będą mogli się zgodzić na nowe rzeczy.
  revision: 0,

  guiOptions: {
    consentModal: {
      layout: 'box',
      position: 'bottom left',
      equalWeightButtons: true, // „Zgadzam się” i „Tylko niezbędne” wyglądają tak samo
      flipButtons: false,
    },
    preferencesModal: {
      layout: 'box',
      equalWeightButtons: true,
      flipButtons: false,
    },
  },

  categories: {
    necessary: { enabled: true, readOnly: true },
    media: { services: servicesFor('media') },
  },

  language: {
    default: 'pl',
    translations: {
      pl: {
        consentModal: {
          title: 'Treści zewnętrzne i pliki cookies',
          description:
            'Strona DBS nie śledzi odwiedzających. Na stronie osadzane mogą być filmy z servisów (np. YouTube)' +
            ', które mogą zapisywać własne pliki cookies. ' +
            'Są one ładowane tylko za Twoją zgodą.',
          acceptAllBtn: 'Zgadzam się',
          acceptNecessaryBtn: 'Tylko niezbędne',
          showPreferencesBtn: 'Wybiorę sam',
          footer: `<a href="${POLITYKA}">Polityka prywatności</a>`,
        },
        preferencesModal: {
          title: 'Ustawienia plików cookies',
          acceptAllBtn: 'Zgadzam się na wszystko',
          acceptNecessaryBtn: 'Tylko niezbędne',
          savePreferencesBtn: 'Zapisz mój wybór',
          closeIconLabel: 'Zamknij',
          serviceCounterLabel: 'usługa|usługi',
          sections: [
            {
              title: 'Jak to działa',
              description:
                'Strona używa tylko cookies niezbędnych do działania (m.in. do zapamiętania tego wyboru). ' +
                'Treści innych serwisów ładowane są dopiero po Twojej zgodzie – możesz ją wyrazić tutaj ' +
                'albo klikając „Załaduj” przy konkretnym filmie.',
            },
            {
              title: 'Niezbędne',
              description: 'Konieczne do działania strony i zapamiętania Twojego wyboru. Nie da się ich wyłączyć.',
              linkedCategory: 'necessary',
            },
            {
              title: 'Filmy',
              description:
                'Osadzone filmy z YouTube lub innych serwisów. Serwisy te mogą zapisywać pliki cookies i przetwarzać ' +
                'Twój adres IP zgodnie z własnymi zasadami prywatności.',
              linkedCategory: 'media',
            },
            {
              title: 'Więcej informacji',
              description: `Szczegóły znajdziesz w <a href="${POLITYKA}">polityce prywatności</a>.`,
            },
          ],
        },
      },
    },
  },
}
