import Link from 'next/link';
import type { AdminViewServerProps } from 'payload';
import { listAccounts } from '@/lib/harcerz/client';
import { formatPercent, formatRelative } from '@/lib/harcerz/format';
import {
  ACCOUNT_SOURCE_LABELS,
  ACCOUNT_STATUS_LABELS,
  PLATFORM_LABELS,
  accountSourceLabel,
  accountStatusLabel,
  accountStatusTone,
  proposalKindLabel,
  reasonLabel,
} from '@/lib/harcerz/labels';
import { accountFilters, first } from '@/lib/harcerz/params';
import { ACCOUNT_SOURCES, ACCOUNT_STATUSES, PLATFORMS } from '@/lib/harcerz/types';
import { AddAccountForm } from '../accounts/AddAccountForm';
import { HarcerzPage, harcerzContext } from '../HarcerzPage';
import { ApiProblem, Empty, FilterChips, Pager, PlatformTag, Section, Tone, UrlLink } from '../ui';

const ACCOUNTS_PER_PAGE = 100;

export async function AccountsView(props: AdminViewServerProps) {
  const ctx = harcerzContext(props);
  const { paths } = ctx;
  const searchParams = props.searchParams;
  const filters = accountFilters(searchParams);
  const result = await listAccounts({ limit: ACCOUNTS_PER_PAGE, ...filters });

  return (
    <HarcerzPage view={props} ctx={ctx} title="Źródła" crumbs={[{ label: 'Źródła' }]} tab="accounts">
      {ctx.canAct && (
        <Section>
          <AddAccountForm accountsPath={paths.accounts} initialOpen={first(searchParams, 'add') === '1'} />
        </Section>
      )}
      <FilterChips
        path={paths.accounts}
        searchParams={searchParams}
        param="status"
        current={filters.status}
        chips={[{ label: 'Wszystkie', value: null }, ...ACCOUNT_STATUSES.map((s) => ({ label: ACCOUNT_STATUS_LABELS[s], value: s }))]}
      />
      <FilterChips
        path={paths.accounts}
        searchParams={searchParams}
        param="source"
        current={filters.source}
        chips={[
          { label: 'Każde źródło', value: null },
          ...ACCOUNT_SOURCES.map((s) => ({ label: ACCOUNT_SOURCE_LABELS[s], value: s })),
        ]}
      />
      <FilterChips
        path={paths.accounts}
        searchParams={searchParams}
        param="platform"
        current={filters.platform}
        chips={[{ label: 'Każdy typ', value: null }, ...PLATFORMS.map((p) => ({ label: PLATFORM_LABELS[p], value: p }))]}
      />

      <Section>
        {!result.ok ? (
          <ApiProblem error={result} />
        ) : result.data.data.length === 0 ? (
          <Empty>Brak źródeł dla tych filtrów.</Empty>
        ) : (
          <>
            <div className="harcerz-table-wrap">
              <table className="harcerz-table">
                <thead>
                  <tr>
                    <th>Źródło</th>
                    <th>Status</th>
                    <th>Źródło</th>
                    <th className="num" title="Udane / wszystkie sprawdzenia w okresie przeglądu">
                      Sprawdzenia
                    </th>
                    <th className="num">Istotne publikacje</th>
                    <th className="num">W digestach</th>
                    <th className="num">Wybrane / odrzucone</th>
                    <th>Ostatnio</th>
                    <th>Uwagi</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.data.map((account) => {
                    const p = account.performance;
                    return (
                      <tr key={account.id}>
                        <td>
                          <Link href={paths.account(account.id)} prefetch={false}>
                            <strong>{account.name || account.url}</strong>
                          </Link>
                          <br />
                          <span className="harcerz-pills">
                            <PlatformTag platform={account.platform} />
                            <span className="harcerz-muted">
                              <UrlLink url={account.url} max={50} />
                            </span>
                          </span>
                        </td>
                        <td>
                          <Tone tone={accountStatusTone(account.status)}>{accountStatusLabel(account.status)}</Tone>
                        </td>
                        <td>{accountSourceLabel(account.source)}</td>
                        <td className="num">
                          {p.ok_checks} / {p.checks}
                          <br />
                          <span className="harcerz-muted">{formatPercent(p.ok_rate)}</span>
                        </td>
                        <td className="num">{p.relevant_posts}</td>
                        <td className="num">{p.digest_items}</td>
                        <td className="num">
                          {p.selected} / {p.rejected}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>{formatRelative(p.last_checked_at)}</td>
                        <td>
                          <span className="harcerz-pills">
                            {account.at_risk_reason && <Tone tone="warning">{reasonLabel(account.at_risk_reason)}</Tone>}
                            {account.pending_proposal && (
                              <Tone tone="dark">propozycja: {proposalKindLabel(account.pending_proposal.kind)}</Tone>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager path={paths.accounts} searchParams={searchParams} nextCursor={result.data.next_cursor} />
          </>
        )}
      </Section>
    </HarcerzPage>
  );
}
