import Link from 'next/link';
import type { AdminViewServerProps } from 'payload';
import { listItems } from '@/lib/harcerz/client';
import { REVIEW_STATUS_FILTER_LABELS } from '@/lib/harcerz/labels';
import { hrefWith, itemFilters } from '@/lib/harcerz/params';
import { REVIEW_STATUSES } from '@/lib/harcerz/types';
import { HarcerzPage, harcerzContext } from '../HarcerzPage';
import { ItemCard } from '../ItemCard';
import { Reviewable } from '../review/Reviewable';
import { ApiProblem, Empty, Pager, Section } from '../ui';

const ITEMS_PER_PAGE = 50;

/** The queue the downstream agents read: selected items across digests, filterable. */
export async function ItemsView(props: AdminViewServerProps) {
  const ctx = harcerzContext(props);
  const { paths } = ctx;
  const searchParams = props.searchParams;
  const { filters, status } = itemFilters(searchParams);
  const result = await listItems({ limit: ITEMS_PER_PAGE, ...filters });

  return (
    <HarcerzPage view={props} ctx={ctx} title="Do przetworzenia" crumbs={[{ label: 'Do przetworzenia' }]} tab="items">
      <p className="harcerz-muted">
        Wybrane publikacje trafiają do agentów, którzy piszą artykuły i posty. Ta lista pokazuje to samo, co widzą agenci.
      </p>

      {/* A plain GET form: filtering works without client-side JavaScript. */}
      <form className="harcerz-filters" method="get" action={paths.items}>
        <label>
          Status
          <select name="review_status" defaultValue={status}>
            {REVIEW_STATUSES.map((s) => (
              <option key={s} value={s}>
                {REVIEW_STATUS_FILTER_LABELS[s]}
              </option>
            ))}
            <option value="all">Wszystkie</option>
          </select>
        </label>
        <label>
          Kategoria
          <input name="category" type="text" defaultValue={filters.category ?? ''} placeholder="np. research" />
        </label>
        <label>
          Min. istotność
          <input name="min_relevance" type="number" min={0} max={10} defaultValue={filters.min_relevance ?? ''} />
        </label>
        <label>
          Digest od
          <input name="since" type="date" defaultValue={filters.since ?? ''} />
        </label>
        <label>
          Digest do
          <input name="until" type="date" defaultValue={filters.until ?? ''} />
        </label>
        {filters.account_id && <input type="hidden" name="account_id" value={filters.account_id} />}
        {filters.digest_id && <input type="hidden" name="digest_id" value={filters.digest_id} />}
        <div className="harcerz-filters__actions">
          <button type="submit">Filtruj</button>
          <Link href={paths.items} prefetch={false}>
            Wyczyść
          </Link>
        </div>
      </form>

      {(filters.account_id || filters.digest_id) && (
        <nav className="harcerz-chips" aria-label="Aktywne filtry">
          {filters.account_id && (
            <Link className="harcerz-chip harcerz-chip--active" href={hrefWith(paths.items, searchParams, { account_id: null })} prefetch={false}>
              źródło #{filters.account_id} ✕
            </Link>
          )}
          {filters.digest_id && (
            <Link className="harcerz-chip harcerz-chip--active" href={hrefWith(paths.items, searchParams, { digest_id: null })} prefetch={false}>
              digest #{filters.digest_id} ✕
            </Link>
          )}
        </nav>
      )}

      <Section>
        {!result.ok ? (
          <ApiProblem error={result} />
        ) : result.data.data.length === 0 ? (
          <Empty>Brak publikacji dla tych filtrów.</Empty>
        ) : (
          <>
            <Reviewable canAct={ctx.canAct} keyboard>
              <div className="harcerz-items">
                {result.data.data.map((item) => (
                  <ItemCard key={item.id} item={item} paths={paths} showDigest />
                ))}
              </div>
            </Reviewable>
            <Pager path={paths.items} searchParams={searchParams} nextCursor={result.data.next_cursor} />
          </>
        )}
      </Section>
    </HarcerzPage>
  );
}
