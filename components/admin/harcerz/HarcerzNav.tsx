// "Harcerz" group in the admin nav (admin.components.afterNavLinks). No API calls: the nav must never wait on harcerz-api.
import type { ServerProps } from 'payload';
import { HarcerzNavLinks } from './HarcerzNavLinks';
import { harcerzPaths } from './paths';

export function HarcerzNav({ user, payload }: ServerProps) {
  if (!user) return null;
  const paths = harcerzPaths(payload.config.routes.admin);
  return (
    <HarcerzNavLinks
      links={[
        { href: paths.overview, label: 'Przegląd', exact: true },
        { href: paths.items, label: 'Do przetworzenia' },
        { href: paths.accounts, label: 'Konta' },
        { href: paths.proposals, label: 'Propozycje kont' },
      ]}
      // the digest view belongs to Przegląd
      aliases={{ [`${paths.overview}/digests`]: paths.overview }}
    />
  );
}
