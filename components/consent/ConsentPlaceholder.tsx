'use client'

import type { CSSProperties } from 'react'

type Props = {
  label: string
  onAccept: () => void
  /** Link, pod którym treść działa bez osadzania (np. film na YouTube, zbiórka na FaniMani). */
  fallbackUrl?: string
  fallbackLabel?: string
  style?: CSSProperties
}

export function ConsentPlaceholder({ label, onAccept, fallbackUrl, fallbackLabel, style }: Props) {
  return (
    <div className="consent-embed consent-embed--placeholder" style={style}>
      <div className="consent-embed__notice">
        <p>
          Ta treść pochodzi z serwisu {label}, który może zapisać własne pliki cookies.{' '}
          Kliknięcie „Załaduj” zapamięta zgodę dla wszystkich treści z {label} na tej stronie
          (szczegóły w polityce prywatności).
        </p>
        <div className="consent-embed__actions">
          <button type="button" className="consent-embed__btn" onClick={onAccept}>
            Załaduj
          </button>
          {fallbackUrl && (
            <a className="consent-embed__link" href={fallbackUrl} target="_blank" rel="noopener noreferrer">
              {fallbackLabel ?? `Otwórz w serwisie ${label}`}
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
