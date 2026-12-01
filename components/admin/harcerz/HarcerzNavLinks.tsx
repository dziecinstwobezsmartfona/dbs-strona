'use client';
// Same markup and classes as Payload's default nav (DefaultNavClient), so the group looks native.
// The to-do counts load after render (server action, cached for a minute on the server), so navigation never
// waits on harcerz-api; they reload on navigation and after any Harcerz change in this tab.
import { Link, NavGroup } from '@payloadcms/ui';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getHarcerzCounts, type HarcerzCounts } from '@/lib/harcerz/actions';
import { HARCERZ_CHANGED_EVENT } from './useAction';

type NavLink = { href: string; label: string; exact?: boolean; count?: keyof HarcerzCounts };

type Props = {
  links: NavLink[];
  /** Path prefixes that count as another link, e.g. digests under Przegląd. */
  aliases?: Record<string, string>;
};

const isUnder = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

function useCounts(pathname: string): HarcerzCounts | null {
  const [counts, setCounts] = useState<HarcerzCounts | null>(null);
  const [changes, setChanges] = useState(0);

  useEffect(() => {
    const bump = () => setChanges((n) => n + 1);
    window.addEventListener(HARCERZ_CHANGED_EVENT, bump);
    return () => window.removeEventListener(HARCERZ_CHANGED_EVENT, bump);
  }, []);

  useEffect(() => {
    let current = true;
    getHarcerzCounts()
      .then((next) => current && setCounts(next))
      .catch(() => current && setCounts(null));
    return () => {
      current = false;
    };
  }, [pathname, changes]);

  return counts;
}

export function HarcerzNavLinks({ links, aliases = {} }: Props) {
  const pathname = usePathname();
  const counts = useCounts(pathname);
  const aliased = Object.entries(aliases).find(([prefix]) => isUnder(pathname, prefix))?.[1];
  return (
    <NavGroup label="Harcerz">
      {links.map(({ href, label, exact, count }) => {
        const active = aliased ? aliased === href : exact ? pathname === href : isUnder(pathname, href);
        const value = count && counts ? counts[count] : 0;
        const content = (
          <>
            {active && <div className="nav__link-indicator" />}
            <span className="nav__link-label">{label}</span>
            {value > 0 && (
              <span className="harcerz-nav-count" aria-label={`${value} do decyzji`}>
                {value}
              </span>
            )}
          </>
        );
        return pathname === href ? (
          <div key={href} className="nav__link">
            {content}
          </div>
        ) : (
          <Link key={href} className="nav__link" href={href} prefetch={false}>
            {content}
          </Link>
        );
      })}
    </NavGroup>
  );
}
