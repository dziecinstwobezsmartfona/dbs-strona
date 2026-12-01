// Small server-rendered building blocks shared by the Harcerz admin views.
import { Banner, Pill } from '@payloadcms/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { HarcerzError } from '@/lib/harcerz/client';
import { displayUrl } from '@/lib/harcerz/format';
import { platformLabel, type PillTone } from '@/lib/harcerz/labels';
import { PROBLEM_MESSAGES } from '@/lib/harcerz/messages';
import { hrefWith, type SearchParams } from '@/lib/harcerz/params';
import type { ReviewCounts } from '@/lib/harcerz/types';

// ---------------------------------------------------------------- API problems

/** A banner for a failed API call. `notFound` replaces the generic 404 message. */
export function ApiProblem({ error, notFound }: { error: HarcerzError<unknown>; notFound?: ReactNode }) {
  const message = error.kind === 'not_found' && notFound ? notFound : PROBLEM_MESSAGES[error.kind];
  return <Banner type={error.kind === 'not_found' ? 'info' : 'error'}>{message}</Banner>;
}

// ---------------------------------------------------------------- pills and links

export function Tone({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <Pill pillStyle={tone} size="small">
      {children}
    </Pill>
  );
}

export function CountsPills({ counts }: { counts: ReviewCounts }) {
  return (
    <span className="harcerz-pills">
      <Tone tone="light">{counts.pending} oczekuje</Tone>
      <Tone tone="success">{counts.selected} wybrane</Tone>
      <Tone tone="error">{counts.rejected} odrzucone</Tone>
    </span>
  );
}

/** A link that leaves the admin (a publication, an account, a trace). `title` is shown as a tooltip. */
export function ExternalLink({ href, title, children }: { href: string; title?: string; children: ReactNode }) {
  return (
    <a className="harcerz-external" href={href} title={title} target="_blank" rel="noopener noreferrer">
      {children}
      <span aria-hidden="true"> ↗</span>
    </a>
  );
}

/** An account URL, readable: decoded and cut to `max` characters, the whole text in a tooltip when it was cut. */
export function UrlLink({ url, max }: { url: string; max?: number }) {
  const { text, full } = displayUrl(url, max);
  return (
    <ExternalLink href={url} title={text === full ? undefined : full}>
      {text}
    </ExternalLink>
  );
}

/** Facebook / Strona / blog / Badania; an unknown platform as its plain name. */
export function PlatformTag({ platform }: { platform: string }) {
  return <Tone tone="light-gray">{platformLabel(platform)}</Tone>;
}

// ---------------------------------------------------------------- layout

export function Section({ title, actions, children }: { title?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="harcerz-section">
      {(title || actions) && (
        <div className="harcerz-section__head">
          {title && <h2 className="harcerz-section__title">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="harcerz-empty">{children}</p>;
}

/** Label/value pairs, e.g. account performance. */
export function Facts({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="harcerz-facts">
      {items.map(([label, value], i) => (
        <div key={i} className="harcerz-facts__item">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---------------------------------------------------------------- filters and paging

export type Chip = { label: ReactNode; value: string | null };

/** Links that set one query parameter; `value: null` is "all". */
export function FilterChips({
  path,
  searchParams,
  param,
  current,
  chips,
}: {
  path: string;
  searchParams: SearchParams;
  param: string;
  current: string | undefined;
  chips: Chip[];
}) {
  return (
    <nav className="harcerz-chips" aria-label="Filtr">
      {chips.map((chip) => {
        const active = (chip.value ?? undefined) === current;
        return (
          <Link
            key={chip.value ?? 'all'}
            href={hrefWith(path, searchParams, { [param]: chip.value })}
            className={`harcerz-chip${active ? ' harcerz-chip--active' : ''}`}
            aria-current={active ? 'true' : undefined}
            prefetch={false}
          >
            {chip.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Forward-only paging with the API's opaque cursor; "back" is the browser's. */
export function Pager({ path, searchParams, nextCursor }: { path: string; searchParams: SearchParams; nextCursor: string | null }) {
  const onLaterPage = Boolean(searchParams?.cursor);
  if (!nextCursor && !onLaterPage) return null;
  return (
    <nav className="harcerz-pager" aria-label="Strony">
      {onLaterPage ? (
        <Link href={hrefWith(path, searchParams, { cursor: null })} prefetch={false}>
          ← Pierwsza strona
        </Link>
      ) : (
        <span />
      )}
      {nextCursor && (
        <Link href={hrefWith(path, searchParams, { cursor: nextCursor })} prefetch={false}>
          Następna strona →
        </Link>
      )}
    </nav>
  );
}

// ---------------------------------------------------------------- free-form JSON

function renderValue(value: unknown): ReactNode {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'tak' : 'nie';
  if (typeof value === 'number' || typeof value === 'string') {
    return typeof value === 'string' && /^https?:\/\//.test(value) ? <ExternalLink href={value}>{value}</ExternalLink> : String(value);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '—';
    if (value.every((v) => typeof v !== 'object' || v === null)) return value.map(String).join(', ');
    return (
      <ol className="harcerz-json__list">
        {value.map((v, i) => (
          <li key={i}>{renderValue(v)}</li>
        ))}
      </ol>
    );
  }
  return <JsonDetails data={value as Record<string, unknown>} />;
}

/** A generic view of a JSON object (stats, evidence, discovery) for keys the UI doesn't render on its own. */
export function JsonDetails({ data, omit = [] }: { data: Record<string, unknown>; omit?: string[] }) {
  const entries = Object.entries(data).filter(([key]) => !omit.includes(key));
  if (entries.length === 0) return null;
  return (
    <dl className="harcerz-json">
      {entries.map(([key, value]) => (
        <div key={key} className="harcerz-json__row">
          <dt>{key.replaceAll('_', ' ')}</dt>
          <dd>{renderValue(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
