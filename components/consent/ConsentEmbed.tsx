'use client'

import { ConsentPlaceholder } from './ConsentPlaceholder'
import { SERVICES, type ServiceName } from './services'
import { useServiceConsent } from './useServiceConsent'

type Props = {
  service: ServiceName
  /** Adres iframe'a (np. https://www.youtube-nocookie.com/embed/ID). */
  src: string
  /** Tytuł iframe'a – czytają go czytniki ekranu. */
  title: string
  /** Proporcje, np. '16 / 9' (filmy). Podaj ALBO aspectRatio, ALBO height. */
  aspectRatio?: string
  /** Stała wysokość w px (np. widżety wpłat). */
  height?: number
  fallbackUrl?: string
  fallbackLabel?: string
  allow?: string
}

/** Iframe, który ładuje się dopiero po zgodzie na dany serwis. */
export function ConsentEmbed({
  service,
  src,
  title,
  aspectRatio = '16 / 9',
  height,
  fallbackUrl,
  fallbackLabel,
  allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen',
}: Props) {
  const { accepted, accept } = useServiceConsent(service)
  const style = height ? { height } : { aspectRatio }

  if (!accepted) {
    return (
      <ConsentPlaceholder
        label={SERVICES[service].label}
        onAccept={accept}
        fallbackUrl={fallbackUrl}
        fallbackLabel={fallbackLabel}
        style={style}
      />
    )
  }

  return (
    <div className="consent-embed" style={style}>
      <iframe
        src={src}
        title={title}
        allow={allow}
        allowFullScreen
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  )
}
