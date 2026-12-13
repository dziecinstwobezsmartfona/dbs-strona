/**
 * Zamienia zwykły link do filmu (taki, jaki redaktor wkleja w Payload) na adres do osadzenia.
 * Bez 'use client' – działa w Payload (walidacja pola) i w komponentach serwerowych.
 */
export type VideoEmbed = {
  service: 'youtube'
  /** Adres iframe'a. */
  src: string
  /** Link do obejrzenia filmu w serwisie (dla osób bez zgody). */
  watchUrl: string
}

const YT_ID = /^[\w-]{11}$/

/** „90”, „90s” albo „1m30s” → 90 */
function parseStart(value: string | null): number {
  if (!value) return 0
  if (/^\d+s?$/.test(value)) return parseInt(value, 10)
  const m = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/)
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0
}

export function toVideoEmbed(input: string): VideoEmbed | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m)\./, '')

  // YouTube: watch?v=ID, youtu.be/ID, /embed/ID, /shorts/ID, /live/ID
  let ytId: string | null = null
  if (host === 'youtu.be') ytId = url.pathname.slice(1).split('/')[0]
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    ytId = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1] ?? null
  }
  if (ytId && YT_ID.test(ytId)) {
    const startSec = parseStart(url.searchParams.get('t') ?? url.searchParams.get('start'))
    return {
      service: 'youtube',
      src: `https://www.youtube-nocookie.com/embed/${ytId}?controls=0&modestbranding=1&rel=0&iv_load_policy=3&disablekb=1${startSec > 0 ? `&start=${startSec}` : ''}`,
      watchUrl: `https://www.youtube.com/watch?v=${ytId}`,
    }
  }

  return null
}
