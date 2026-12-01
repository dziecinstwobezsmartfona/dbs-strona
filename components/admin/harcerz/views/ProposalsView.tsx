import Link from 'next/link';
import type { AdminViewServerProps } from 'payload';
import { listProposals } from '@/lib/harcerz/client';
import { hrefWith, proposalFilters } from '@/lib/harcerz/params';
import { HarcerzPage, harcerzContext } from '../HarcerzPage';
import { ProposalCard } from '../ProposalCard';
import { ApiProblem, Empty, Pager, Section } from '../ui';

const PROPOSALS_PER_PAGE = 50;

/** Pending proposals (by kind) and the history; editors decide them on the cards. */
export async function ProposalsView(props: AdminViewServerProps) {
  const ctx = harcerzContext(props);
  const { paths } = ctx;
  const searchParams = props.searchParams;
  const filters = proposalFilters(searchParams);
  const result = await listProposals({ limit: PROPOSALS_PER_PAGE, ...filters });

  const history = filters.status !== 'pending';
  const tabs = [
    { label: 'Dodaj', href: hrefWith(paths.proposals, {}, { kind: 'add' }), active: !history && filters.kind === 'add' },
    { label: 'Usuń', href: hrefWith(paths.proposals, {}, { kind: 'remove' }), active: !history && filters.kind === 'remove' },
    { label: 'Wszystkie oczekujące', href: paths.proposals, active: !history && !filters.kind },
    { label: 'Historia', href: hrefWith(paths.proposals, {}, { status: 'all' }), active: history },
  ];

  return (
    <HarcerzPage view={props} ctx={ctx} title="Propozycje źródeł" crumbs={[{ label: 'Propozycje źródeł' }]} tab="proposals">
      <nav className="harcerz-chips" aria-label="Rodzaj propozycji">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            prefetch={false}
            className={`harcerz-chip${t.active ? ' harcerz-chip--active' : ''}`}
            aria-current={t.active ? 'true' : undefined}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <Section>
        {!result.ok ? (
          <ApiProblem error={result} />
        ) : result.data.data.length === 0 ? (
          <Empty>{history ? 'Brak propozycji.' : 'Brak oczekujących propozycji.'}</Empty>
        ) : (
          <>
            <div className="harcerz-items">
              {result.data.data.map((proposal) => (
                <ProposalCard key={proposal.id} proposal={proposal} paths={paths} canAct={ctx.canAct} />
              ))}
            </div>
            <Pager path={paths.proposals} searchParams={searchParams} nextCursor={result.data.next_cursor} />
          </>
        )}
      </Section>
    </HarcerzPage>
  );
}
