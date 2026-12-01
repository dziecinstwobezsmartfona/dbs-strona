// "Harcerz" group in the admin nav (admin.components.afterNavLinks). No API calls here: the nav must never wait on
// harcerz-api, so the client part loads the counts after render.
import type { ServerProps } from 'payload';
import { HarcerzNavLinks } from './HarcerzNavLinks';
import { harcerzPaths } from './paths';
import './harcerz.scss';

export function HarcerzNav({ user, payload }: ServerProps) {
  if (!user) return null;
  const paths = harcerzPaths(payload.config.routes.admin);
  return (
    <HarcerzNavLinks
      links={[
        { href: paths.overview, label: 'Przegląd', exact: true, count: 'pendingItems' },
        { href: paths.items, label: 'Do przetworzenia' },
        { href: paths.accounts, label: 'Źródła' },
        { href: paths.proposals, label: 'Propozycje źródeł', count: 'pendingProposals' },
      ]}
      // the digest view belongs to Przegląd
      aliases={{ [`${paths.overview}/digests`]: paths.overview }}
    />
  );
}
