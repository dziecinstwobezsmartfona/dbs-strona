import Link from 'next/link';
import type { AdminViewServerProps } from 'payload';
import { getSummary, listDigests } from '@/lib/harcerz/client';
import { digestStats } from '@/lib/harcerz/evidence';
import { formatDay } from '@/lib/harcerz/format';
import { hrefWith, pagingParams } from '@/lib/harcerz/params';
import { HarcerzPage, harcerzContext } from '../HarcerzPage';
import { ApiProblem, CountsPills, Empty, ExternalLink, Pager, Section } from '../ui';

const DIGESTS_PER_PAGE = 20;

export async function OverviewView(props: AdminViewServerProps) {
  const ctx = harcerzContext(props);
  const { paths } = ctx;
  const searchParams = props.searchParams;
  const [summary, digests] = await Promise.all([
    getSummary(),
    listDigests({ limit: DIGESTS_PER_PAGE, ...pagingParams(searchParams) }),
  ]);

  return (
    <HarcerzPage view={props} ctx={ctx} title="Harcerz" tab="overview">
      {!summary.ok ? (
        <ApiProblem error={summary} />
      ) : (
        <Section title="Do przejrzenia">
          <div className="harcerz-grid">
            <Link
              className="harcerz-card"
              // the same window the API counted, so the list matches the number
              href={hrefWith(paths.items, {}, { review_status: 'pending', since: summary.data.pending_since })}
              prefetch={false}
            >
              <span className="harcerz-card__number">{summary.data.pending_items}</span>
              <span className="harcerz-card__meta">
                Publikacje czekające na decyzję
                <br />
                {summary.data.review_window_days === 1 ? 'z ostatniego dnia' : `z ostatnich ${summary.data.review_window_days} dni`}{' '}
                (od {formatDay(summary.data.pending_since)})
              </span>
            </Link>
            <Link className="harcerz-card" href={hrefWith(paths.proposals, {}, { kind: 'add' })} prefetch={false}>
              <span className="harcerz-card__number">{summary.data.pending_proposals.add}</span>
              <span className="harcerz-card__meta">
                Propozycje dodania źródła
              </span>
            </Link>
            <Link className="harcerz-card" href={hrefWith(paths.proposals, {}, { kind: 'remove' })} prefetch={false}>
              <span className="harcerz-card__number">{summary.data.pending_proposals.remove}</span>
              <span className="harcerz-card__meta">
                Propozycje usunięcia źródła
              </span>
            </Link>
            {summary.data.latest_digest && (
              <div className="harcerz-card">
                <span className="harcerz-card__meta">Ostatni digest</span>
                <p className="harcerz-card__title">
                  <Link href={paths.digest(summary.data.latest_digest.digest_date)} prefetch={false}>
                    {formatDay(summary.data.latest_digest.digest_date)}
                  </Link>
                </p>
                {summary.data.latest_digest.langsmith_trace_url && (
                  <span className="harcerz-card__meta">
                    <ExternalLink href={summary.data.latest_digest.langsmith_trace_url}>Ślad w LangSmith</ExternalLink>
                  </span>
                )}
              </div>
            )}
          </div>
        </Section>
      )}

      <Section title="Digesty">
        {!digests.ok ? (
          <ApiProblem error={digests} />
        ) : digests.data.data.length === 0 ? (
          <Empty>Brak digestów.</Empty>
        ) : (
          <>
            <div className="harcerz-table-wrap">
              <table className="harcerz-table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Nagłówek</th>
                    <th>Publikacje</th>
                    <th className="num">Źródła OK / błędy</th>
                    <th>Ślad</th>
                  </tr>
                </thead>
                <tbody>
                  {digests.data.data.map((digest) => {
                    const stats = digestStats(digest.stats);
                    return (
                      <tr key={digest.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <Link href={paths.digest(digest.digest_date)} prefetch={false}>
                            {formatDay(digest.digest_date)}
                          </Link>
                        </td>
                        <td>{digest.headline ?? <span className="harcerz-muted">bez nagłówka</span>}</td>
                        <td>
                          <CountsPills counts={digest.counts} />
                        </td>
                        <td className="num">
                          {stats.accountsOk ?? '—'} / {stats.accountsFailed ?? '—'}
                        </td>
                        <td>
                          {digest.langsmith_trace_url ? <ExternalLink href={digest.langsmith_trace_url}>LangSmith</ExternalLink> : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager path={paths.overview} searchParams={searchParams} nextCursor={digests.data.next_cursor} />
          </>
        )}
      </Section>
    </HarcerzPage>
  );
}
