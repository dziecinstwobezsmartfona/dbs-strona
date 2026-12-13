'use client'

import { useCallback, useSyncExternalStore } from 'react'
import * as CookieConsent from 'vanilla-cookieconsent'
import { SERVICES, type ServiceName } from './services'

// cc:onConsent – przy wejściu na stronę z zapisaną zgodą i przy pierwszej zgodzie; cc:onChange – przy zmianie ustawień
function subscribe(onStoreChange: () => void) {
  window.addEventListener('cc:onConsent', onStoreChange)
  window.addEventListener('cc:onChange', onStoreChange)
  return () => {
    window.removeEventListener('cc:onConsent', onStoreChange)
    window.removeEventListener('cc:onChange', onStoreChange)
  }
}

/** Czy jest zgoda na serwis i jak ją wyrazić. */
export function useServiceConsent(service: ServiceName) {
  const { category } = SERVICES[service]
  const accepted = useSyncExternalStore(
    subscribe,
    () => CookieConsent.acceptedService(service, category),
    () => false, // serwer i hydracja: zawsze zaślepka, więc HTML się zgadza
  )

  /** Zgoda na ten jeden serwis (np. wszystkie filmy z YouTube), bez ruszania pozostałych. */
  const accept = useCallback(() => {
    const current = CookieConsent.getUserPreferences().acceptedServices[category] ?? []
    CookieConsent.acceptService([...new Set([...current, service])], category) // wywołuje cc:onConsent / cc:onChange
    CookieConsent.hide()
  }, [service, category])

  return { accepted, accept }
}
