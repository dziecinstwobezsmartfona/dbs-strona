'use client'

import { useEffect } from 'react'
import * as CookieConsent from 'vanilla-cookieconsent'
import 'vanilla-cookieconsent/dist/cookieconsent.css'
import './consent.css'
import { cookieConsentConfig } from './cookieconsent-config'

/**
 * Uruchamia baner. Wstaw raz, w layoucie części publicznej strony
 * (nie w layoucie panelu Payload).
 * CookieConsent sam pilnuje, żeby nie uruchomić się dwa razy (np. w React StrictMode).
 */
export function ConsentProvider() {
  useEffect(() => {
    CookieConsent.run(cookieConsentConfig)
  }, [])

  return null
}
