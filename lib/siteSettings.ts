import { cache } from 'react';
import { getPayload } from 'payload';
import configPromise from '@payload-config';

/**
 * "Konfiguracja strony", read once per request: the footer (on every page) and the page itself share it.
 * Fields not saved yet come back with their defaults (Payload applies them when reading a global).
 */
export const getSiteSettings = cache(async () => {
  const payload = await getPayload({ config: configPromise });
  return payload.findGlobal({ slug: 'site-settings', depth: 1 });
});
