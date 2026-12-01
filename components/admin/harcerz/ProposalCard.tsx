// A proposal to add or remove an account, with its evidence, and Akceptuj / Odrzuć for editors while it's pending.
import Link from 'next/link';
import { DISCOVERY_KEYS, REMOVAL_KEYS, discovery, otherKeys, removalEvidence, type SiteProfile } from '@/lib/harcerz/evidence';
import { displayUrl, formatDateTime, formatDay, formatPercent, formatPostedAt } from '@/lib/harcerz/format';
import {
  accountStatusLabel,
  accountStatusTone,
  outcomeLabel,
  proposalKindLabel,
  proposalStatusLabel,
  proposalStatusTone,
  reasonLabel,
  relevanceTone,
  siteKindLabel,
} from '@/lib/harcerz/labels';
import type { Proposal } from '@/lib/harcerz/types';
import type { HarcerzPaths } from './paths';
import { ProposalDecision } from './proposals/ProposalDecision';
import { ExternalLink, Facts, JsonDetails, PlatformTag, Tone, UrlLink } from './ui';

/** A website's profile from the discovery check: what kind of site it is and what it writes about. */
function SiteDetails({ site }: { site: SiteProfile }) {
  return (
    <div className="harcerz-proposal__site">
      <span className="harcerz-pills">
        {site.name && <strong>{site.name}</strong>}
        {site.kind && <Tone tone="light">{siteKindLabel(site.kind)}</Tone>}
        {site.regular && <Tone tone="success">publikuje regularnie</Tone>}
      </span>
      <Facts
        items={[
          ['Język', site.language ?? '—'],
          ['Tematy', site.topics ?? '—'],
        ]}
      />
      {site.reason && <p className="harcerz-muted">{site.reason}</p>}
    </div>
  );
}

export function DiscoveryDetails({ data }: { data: unknown }) {
  const d = discovery(data);
  const rest = otherKeys(data, DISCOVERY_KEYS);
  return (
    <>
      {d.site && <SiteDetails site={d.site} />}
      <Facts
        items={[
          ['Wynik', d.score ?? '—'],
          ['Wzmianki', d.mentions ?? '—'],
          ['W wybranych publikacjach', d.selectedMentions ?? '—'],
          ['Sprawdzone publikacje', d.posts ?? '—'],
          ['Istotne publikacje', d.relevantPosts ?? '—'],
          ['Najwyższa istotność', d.maxRelevance ?? '—'],
          ['Ostatnia publikacja', formatPostedAt(d.latestPost)],
          ['Sprawdzono', formatDay(d.checkedOn)],
        ]}
      />
      {d.searchQueries.length > 0 && (
        <p className="harcerz-card__meta">Znalezione przez wyszukiwanie: {d.searchQueries.join(', ')}</p>
      )}
      {d.examples.length > 0 && (
        <ol className="harcerz-proposal__examples">
          {d.examples.map((example, i) => (
            <li key={i}>
              {example.relevance != null && <Tone tone={relevanceTone(example.relevance)}>{example.relevance}/10</Tone>}{' '}
              <span className="harcerz-proposal__excerpt">{example.excerpt ?? '(bez treści)'}</span>
              {example.reason && <span className="harcerz-muted"> · {example.reason}</span>}{' '}
              {example.url && <ExternalLink href={example.url}>Otwórz</ExternalLink>}
            </li>
          ))}
        </ol>
      )}
      <JsonDetails data={rest} />
    </>
  );
}

function RemovalDetails({ data }: { data: unknown }) {
  const e = removalEvidence(data);
  return (
    <>
      <Facts
        items={[
          ['Sprawdzenia', e.checks != null ? `${e.okChecks ?? '?'} / ${e.checks} udanych` : '—'],
          ['Skuteczność', formatPercent(e.okRate)],
          ['Błędy z rzędu', e.failedInARow ?? '—'],
          ['Nowe publikacje', e.newPosts ?? '—'],
          ['Istotne publikacje', e.relevantPosts ?? '—'],
          ['W digestach', e.digestItems ?? '—'],
          ['Wybrane / odrzucone', e.selected != null ? `${e.selected} / ${e.rejected ?? 0}` : '—'],
          ['Okres', e.windowDays ? `${e.windowDays} dni od ${formatDay(e.since)}` : '—'],
        ]}
      />
      <JsonDetails data={otherKeys(data, REMOVAL_KEYS)} />
    </>
  );
}

type Props = { proposal: Proposal; paths: HarcerzPaths; canAct: boolean };

export function ProposalCard({ proposal, paths, canAct }: Props) {
  const { account, outcome } = proposal;
  // websites carry a profile name from the check; the account's own name wins, the URL is the last resort
  const siteName = proposal.kind === 'add' ? discovery(proposal.evidence).site?.name : undefined;
  const title = account.name || siteName || displayUrl(account.url, 80).text;
  return (
    <article className="harcerz-card harcerz-proposal" id={`proposal-${proposal.id}`}>
      <div className="harcerz-proposal__head">
        <div>
          <h3 className="harcerz-card__title">
            <Link href={paths.account(account.id)} prefetch={false}>
              {title}
            </Link>
          </h3>
          <span className="harcerz-card__meta">
            <UrlLink url={account.url} max={80} />
          </span>
        </div>
        <span className="harcerz-pills">
          <PlatformTag platform={account.platform} />
          <Tone tone={proposal.kind === 'add' ? 'success' : 'error'}>{proposalKindLabel(proposal.kind)}</Tone>
          <Tone tone={proposalStatusTone(proposal.status)}>{proposalStatusLabel(proposal.status)}</Tone>
          <Tone tone={accountStatusTone(account.status)}>źródło: {accountStatusLabel(account.status)}</Tone>
        </span>
      </div>
      <strong>{reasonLabel(proposal.reason)}</strong>
      {proposal.kind === 'add' ? <DiscoveryDetails data={proposal.evidence} /> : <RemovalDetails data={proposal.evidence} />}
      <div className="harcerz-proposal__outcome">
        {proposal.status === 'pending' ? (
          // editors see the outcomes on the buttons below
          !canAct && (
            <>
              <span>Akceptuj: {outcomeLabel(outcome.accept)}</span>
              <span>Odrzuć: {outcomeLabel(outcome.dismiss)}</span>
            </>
          )
        ) : (
          <span>
            {proposalStatusLabel(proposal.status)} {formatDateTime(proposal.decided_at)}
          </span>
        )}
        <span className="harcerz-muted">zgłoszona {formatDateTime(proposal.created_at)}</span>
      </div>
      {canAct && proposal.status === 'pending' && <ProposalDecision proposalId={proposal.id} outcome={outcome} />}
    </article>
  );
}
