// The shell of every Harcerz admin view: login check, the admin template, breadcrumbs, section tabs.
// Payload doesn't run its admin access check for custom views, so this is the check.
import { DefaultTemplate } from '@payloadcms/next/templates';
import { Gutter, SetStepNav } from '@payloadcms/ui';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { AdminViewServerProps } from 'payload';
import { formatAdminURL } from 'payload/shared';
import type { ReactNode } from 'react';
import { checkRole } from '@/collections/users/access/checkRole';
import type { User } from '@/payload-types';
import { hrefWith, type SearchParams } from '@/lib/harcerz/params';
import { harcerzPaths, type HarcerzPaths } from './paths';
import './harcerz.scss';

export type HarcerzContext = {
  paths: HarcerzPaths;
  /** The path of the current view, without the query string. */
  path: string;
  user: User;
  /** Editors and admins may give verdicts and decide proposals (Steps 3–4); viewers only read. */
  canAct: boolean;
};

/**
 * The logged-in user and the view's paths. Redirects to the login page (and back) when nobody is logged in.
 * Uses `req.user`, the full principal, for the role check.
 */
export function harcerzContext(props: AdminViewServerProps): HarcerzContext {
  const { req } = props.initPageResult;
  const adminRoute = req.payload.config.routes.admin;
  const segments = Array.isArray(props.params?.segments) ? props.params.segments : [];
  const path = formatAdminURL({ adminRoute, path: `/${segments.map(encodeURIComponent).join('/')}`, relative: true });
  const user = req.user as User | null;
  if (!user) {
    const login = formatAdminURL({ adminRoute, path: req.payload.config.admin.routes.login, relative: true });
    // come back to the same page, filters included
    const back = hrefWith(path, props.searchParams as SearchParams, { cursor: null });
    redirect(`${login}?redirect=${encodeURIComponent(back)}`);
  }
  return { paths: harcerzPaths(adminRoute), path, user, canAct: checkRole(['admin', 'editor'], user) };
}

type Tab = 'overview' | 'items' | 'accounts' | 'proposals';

type Props = {
  view: AdminViewServerProps;
  ctx: HarcerzContext;
  title: ReactNode;
  /** Breadcrumbs after "Harcerz". */
  crumbs?: { label: string; url?: string }[];
  /** The section tab to highlight. */
  tab?: Tab;
  children: ReactNode;
};

export function HarcerzPage({ view, ctx, title, crumbs = [], tab, children }: Props) {
  const { initPageResult, params, searchParams } = view;
  const { req, permissions, locale, visibleEntities } = initPageResult;
  const { paths } = ctx;
  const tabs: { key: Tab; label: string; href: string }[] = [
    { key: 'overview', label: 'Przegląd', href: paths.overview },
    { key: 'items', label: 'Do przetworzenia', href: paths.items },
    { key: 'accounts', label: 'Źródła', href: paths.accounts },
    { key: 'proposals', label: 'Propozycje źródeł', href: paths.proposals },
  ];
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={view.user}
      visibleEntities={{ collections: visibleEntities?.collections ?? [], globals: visibleEntities?.globals ?? [] }}
    >
      <SetStepNav nav={[{ label: 'Harcerz', url: crumbs.length ? paths.overview : undefined }, ...crumbs]} />
      <Gutter className="harcerz">
        <header className="harcerz-header">
          <h1 className="harcerz-header__title">{title}</h1>
          <nav className="harcerz-tabs" aria-label="Harcerz">
            {tabs.map((t) => (
              <Link
                key={t.key}
                href={t.href}
                prefetch={false}
                className={`harcerz-tabs__tab${t.key === tab ? ' harcerz-tabs__tab--active' : ''}`}
                aria-current={t.key === tab ? 'page' : undefined}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </header>
        {children}
      </Gutter>
    </DefaultTemplate>
  );
}
