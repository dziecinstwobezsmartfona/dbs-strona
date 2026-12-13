/**
 * Jedno miejsce, w którym opisujesz wszystkie zewnętrzne serwisy.
 * Nowy serwis = nowa linijka tutaj + (jeśli to nowa kategoria) sekcja w cookieconsent-config.ts.
 *
 * Plik nie ma 'use client', więc można go importować także w Payload i w komponentach serwerowych.
 */
export const SERVICES = {
  youtube: { category: 'media', label: 'YouTube' }
} as const

export type ServiceName = keyof typeof SERVICES
export type CategoryName = (typeof SERVICES)[ServiceName]['category']

/** Usługi pogrupowane według kategorii, w formacie wymaganym przez CookieConsent. */
export function servicesFor(category: CategoryName) {
  return Object.fromEntries(
    Object.entries(SERVICES)
      .filter(([, s]) => s.category === category)
      .map(([name, s]) => [name, { label: s.label }]),
  )
}
