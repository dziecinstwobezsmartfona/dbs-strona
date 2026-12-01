// URLs of the Harcerz admin views, relative to the admin route (`routes.admin`, '/admin' by default).
import { formatAdminURL } from 'payload/shared';

export type HarcerzPaths = ReturnType<typeof harcerzPaths>;

export function harcerzPaths(adminRoute: string) {
  const base = formatAdminURL({ adminRoute, path: '/harcerz', relative: true });
  return {
    overview: base,
    digest: (date: string) => `${base}/digests/${encodeURIComponent(date)}`,
    items: `${base}/items`,
    accounts: `${base}/accounts`,
    account: (id: number) => `${base}/accounts/${id}`,
    proposals: `${base}/proposals`,
  };
}
