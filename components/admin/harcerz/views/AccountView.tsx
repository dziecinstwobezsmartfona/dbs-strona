import { Banner } from '@payloadcms/ui';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { AdminViewServerProps } from 'payload';
import { getAccount } from '@/lib/harcerz/client';
import { displayUrl, formatDateTime, formatPercent } from '@/lib/harcerz/format';
import {
  accountLinkLabel,
  accountSourceLabel,
  accountStatusLabel,
  accountStatusTone,
  checkStatusLabel,
  checkStatusTone,
  proposalKindLabel,
  reasonLabel,
} from '@/lib/harcerz/labels';
import { accountIdParam, hrefWith } from '@/lib/harcerz/params';
import { AccountDetailsEditor } from '../accounts/AccountDetailsEditor';
import { AccountStatusControl } from '../accounts/AccountStatusControl';
import { HarcerzPage, harcerzContext } from '../HarcerzPage';
import { ItemCard } from '../ItemCard';
import { Reviewable } from '../review/Reviewable';
import { DiscoveryDetails, ProposalCard } from '../ProposalCard';
import { ApiProblem, Empty, ExternalLink, Facts, PlatformTag, Section, Tone } from '../ui';

export async function AccountView(props: AdminViewServerProps) {
  const ctx = harcerzContext(props);
  const id = accountIdParam(props.params?.segments as string[] | undefined);
  if (!id) notFound();
  const { paths } = ctx;
  const result = await getAccount(id);

  if (!result.ok) {
    return (
      <HarcerzPage view={props} ctx={ctx} title={`Źródło #${id}`} crumbs={[{ label: 'Źródła', url: paths.accounts }, { label: `#${id}` }]} tab="accounts">
        <ApiProblem
          error={result}
          notFound={
            <>
              Nie ma źródła #{id}. <Link href={paths.accounts}>Wróć do listy źródeł</Link>.
            </>
          }
        />
      </HarcerzPage>
    );
  }

  const account = result.data;
  const p = account.performance;
  const url = displayUrl(account.url, 80);
  const name = account.name || url.text;

  return (
    <HarcerzPage
      view={props}
      ctx={ctx}
      title={name}
      crumbs={[{ label: 'Źródła', url: paths.accounts }, { label: name }]}
      tab="accounts"
    >
      <Section>
        <p>
          <ExternalLink href={account.url} title={url.full}>
            {accountLinkLabel(account.platform)}
          </ExternalLink>{' '}
          <span className="harcerz-muted" title={url.text === url.full ? undefined : url.full}>
            {url.text}
          </span>
        </p>
        <span className="harcerz-pills">
          <Tone tone={accountStatusTone(account.status)}>{accountStatusLabel(account.status)}</Tone>
          <Tone tone="light-gray">{accountSourceLabel(account.source)}</Tone>
          <PlatformTag platform={account.platform} />
        </span>
        {account.note && <p>{account.note}</p>}
        <p className="harcerz-muted">
          Dodane {formatDateTime(account.added_at)} · status od {formatDateTime(account.status_changed_at)}
        </p>
        {ctx.canAct && (
          <div className="harcerz-account-controls">
            <AccountStatusControl accountId={account.id} status={account.status} pendingProposal={account.pending_proposal} />
            <AccountDetailsEditor accountId={account.id} name={account.name} note={account.note} />
          </div>
        )}
      </Section>

      {account.pending_proposal && (
        <Banner type="warning">
          Czeka propozycja „{proposalKindLabel(account.pending_proposal.kind)}” dla tego źródła.{' '}
          <a href={`#proposal-${account.pending_proposal.id}`}>Przejdź do propozycji</a> (w historii poniżej). Do czasu decyzji
          statusu źródła nie można zmienić ręcznie.
        </Banner>
      )}
      {account.at_risk_reason && (
        <Banner type="info">Przy następnym przeglądzie źródeł agent zaproponuje usunięcie: {reasonLabel(account.at_risk_reason)}.</Banner>
      )}

      <Section title="Wyniki w okresie przeglądu">
        <Facts
          items={[
            ['Sprawdzenia', `${p.ok_checks} / ${p.checks} udanych`],
            ['Skuteczność', formatPercent(p.ok_rate)],
            ['Błędy z rzędu', p.failed_in_a_row],
            ['Nowe publikacje', p.new_posts],
            ['Istotne publikacje', p.relevant_posts],
            ['W digestach', p.digest_items],
            ['Wybrane / odrzucone', `${p.selected} / ${p.rejected}`],
            ['Ostatnie sprawdzenie', formatDateTime(p.last_checked_at)],
          ]}
        />
      </Section>

      {account.discovery && (
        <Section title="Jak agent znalazł to źródło">
          <DiscoveryDetails data={account.discovery} />
        </Section>
      )}

      <Section title="Ostatnie sprawdzenia">
        {account.checks.length === 0 ? (
          <Empty>Brak sprawdzeń w okresie przeglądu.</Empty>
        ) : (
          <div className="harcerz-table-wrap">
            <table className="harcerz-table">
              <thead>
                <tr>
                  <th>Kiedy</th>
                  <th>Wynik</th>
                  <th className="num">Nowe publikacje</th>
                  <th className="num">Istotne</th>
                  <th className="num">W digeście</th>
                </tr>
              </thead>
              <tbody>
                {account.checks.map((check) => (
                  <tr key={check.checked_at}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(check.checked_at)}</td>
                    <td>
                      <Tone tone={checkStatusTone(check.status)}>{checkStatusLabel(check.status)}</Tone>
                    </td>
                    <td className="num">{check.new_posts}</td>
                    <td className="num">{check.relevant_posts}</td>
                    <td className="num">{check.digest_items}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section
        title="Ostatnie publikacje w digestach"
        actions={
          <Link href={hrefWith(paths.items, {}, { account_id: account.id, review_status: 'all' })} prefetch={false}>
            Wszystkie publikacje źródła →
          </Link>
        }
      >
        {account.items.length === 0 ? (
          <Empty>To źródło nie ma jeszcze publikacji w digestach.</Empty>
        ) : (
          <Reviewable canAct={ctx.canAct}>
            <div className="harcerz-items">
              {account.items.map((item) => (
                <ItemCard key={item.id} item={item} paths={paths} showDigest />
              ))}
            </div>
          </Reviewable>
        )}
      </Section>

      <Section title="Historia propozycji">
        {account.proposals.length === 0 ? (
          <Empty>Brak propozycji dla tego źródła.</Empty>
        ) : (
          <div className="harcerz-items">
            {account.proposals.map((proposal) => (
              <ProposalCard key={proposal.id} proposal={proposal} paths={paths} canAct={ctx.canAct} />
            ))}
          </div>
        )}
      </Section>
    </HarcerzPage>
  );
}
