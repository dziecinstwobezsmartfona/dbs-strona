'use client';
// Same markup and classes as Payload's default nav (DefaultNavClient), so the group looks native.
import { Link, NavGroup } from '@payloadcms/ui';
import { usePathname } from 'next/navigation';

type NavLink = { href: string; label: string; exact?: boolean };

type Props = {
  links: NavLink[];
  /** Path prefixes that count as another link, e.g. digests under Przegląd. */
  aliases?: Record<string, string>;
};

const isUnder = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

export function HarcerzNavLinks({ links, aliases = {} }: Props) {
  const pathname = usePathname();
  const aliased = Object.entries(aliases).find(([prefix]) => isUnder(pathname, prefix))?.[1];
  return (
    <NavGroup label="Harcerz">
      {links.map(({ href, label, exact }) => {
        const active = aliased ? aliased === href : exact ? pathname === href : isUnder(pathname, href);
        const content = (
          <>
            {active && <div className="nav__link-indicator" />}
            <span className="nav__link-label">{label}</span>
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
