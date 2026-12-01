import { describe, expect, it } from 'vitest';
import proposalPage from './__fixtures__/proposal-page.json';
import { DISCOVERY_KEYS, REMOVAL_KEYS, digestStats, discovery, otherKeys, removalEvidence } from './evidence';
import {
  PUBLICATIONS,
  digestUpdatedLabel,
  displayUrl,
  formatDate,
  formatDateTime,
  formatDay,
  formatPercent,
  formatPostedAt,
  formatRelative,
  plural,
  splitPreprint,
} from './format';
import {
  ACCOUNT_SOURCE_LABELS,
  ACCOUNT_STATUS_LABELS,
  PROPOSAL_KIND_LABELS,
  PLATFORM_LABELS,
  PROPOSAL_STATUS_LABELS,
  REASON_LABELS,
  REVIEW_STATUS_LABELS,
  SITE_KIND_LABELS,
  accountLinkLabel,
  accountStatusLabel,
  accountStatusTone,
  itemLinkLabel,
  outcomeLabel,
  platformLabel,
  reasonLabel,
  relevanceTone,
  reviewStatusTone,
  siteKindLabel,
} from './labels';
import { accountFilters, accountIdParam, digestDateParam, hrefWith, itemFilters, proposalFilters } from './params';
import {
  ACCOUNT_SOURCES,
  ACCOUNT_STATUSES,
  PLATFORMS,
  PROPOSAL_KINDS,
  PROPOSAL_REASONS,
  PROPOSAL_STATUSES,
  REVIEW_STATUSES,
} from './types';

describe('labels', () => {
  it.each([
    ['review status', REVIEW_STATUSES, REVIEW_STATUS_LABELS],
    ['account status', ACCOUNT_STATUSES, ACCOUNT_STATUS_LABELS],
    ['account source', ACCOUNT_SOURCES, ACCOUNT_SOURCE_LABELS],
    ['proposal kind', PROPOSAL_KINDS, PROPOSAL_KIND_LABELS],
    ['proposal status', PROPOSAL_STATUSES, PROPOSAL_STATUS_LABELS],
    ['reason', PROPOSAL_REASONS, REASON_LABELS],
    ['platform', PLATFORMS, PLATFORM_LABELS],
  ] as const)('every %s has a label', (_name, values, labels) => {
    expect(Object.keys(labels).sort()).toEqual([...values].sort());
  });

  it('falls back to the raw value for unknown codes, and to a dash for none', () => {
    expect(reasonLabel('brand_new_reason')).toBe('brand_new_reason');
    expect(reasonLabel(null)).toBe('—');
    expect(accountStatusLabel('toString')).toBe('toString'); // no prototype lookups
  });

  it('labels platforms, and shows an unknown platform as plain text', () => {
    expect([platformLabel('facebook'), platformLabel('web'), platformLabel('research')]).toEqual(['Facebook', 'Strona / blog', 'Badania']);
    expect(platformLabel('mastodon')).toBe('mastodon');
  });

  it('labels links by platform, with a neutral fallback', () => {
    expect(itemLinkLabel('research')).toBe('Otwórz publikację');
    expect(itemLinkLabel('web')).toBe('Otwórz artykuł');
    expect(itemLinkLabel('mastodon')).toBe('Otwórz');
    expect(accountLinkLabel('research')).toBe('Otwórz wyszukiwanie');
    expect(accountLinkLabel('toString')).toBe('Otwórz');
  });

  it('labels every website kind', () => {
    expect(Object.keys(SITE_KIND_LABELS)).toHaveLength(10);
    expect(siteKindLabel('public_institution')).toBe('Instytucja publiczna');
    expect(siteKindLabel('podcast')).toBe('podcast');
    expect(siteKindLabel(undefined)).toBe('—');
  });

  it('labels outcomes, including "unchanged"', () => {
    expect(outcomeLabel('active')).toBe('→ Aktywne');
    expect(outcomeLabel(null)).toBe('bez zmian');
  });

  it('picks pill tones', () => {
    expect(reviewStatusTone('selected')).toBe('success');
    expect(reviewStatusTone('unknown')).toBe('light');
    expect(accountStatusTone('paused')).toBe('warning');
    expect([relevanceTone(10), relevanceTone(9), relevanceTone(8), relevanceTone(7), relevanceTone(6), relevanceTone(null)]).toEqual([
      'success',
      'success',
      'light',
      'light',
      'light-gray',
      'light-gray',
    ]);
  });
});

describe('format', () => {
  it('formats calendar days without shifting them', () => {
    expect(formatDay('2026-11-30')).toBe('30 listopada 2026');
    expect(formatDay('2000-01-01')).toBe('1 stycznia 2000');
    expect(formatDay(null)).toBe('—');
  });

  it('shows timestamps in Warsaw time, across the DST change', () => {
    // 23:30 UTC is already the next day in Warsaw (UTC+1 in winter, UTC+2 in summer)
    expect(formatDate('2026-11-30T23:30:00Z')).toBe('1 grudnia 2026');
    expect(formatDateTime('2026-11-30T22:00:57Z')).toMatch(/30 lis 2026.*23:00/);
    expect(formatDateTime('2026-07-01T22:00:00Z')).toMatch(/2 lip 2026.*00:00/);
  });

  it('keeps unparseable input and handles null', () => {
    expect(formatDate('not a date')).toBe('not a date');
    expect(formatDateTime(undefined)).toBe('—');
  });

  it('formats relative times', () => {
    const now = new Date('2026-12-01T12:00:00Z');
    expect(formatRelative('2026-11-29T12:00:00Z', now)).toBe('przedwczoraj');
    expect(formatRelative('2026-11-24T12:00:00Z', now)).toBe('w zeszłym tygodniu');
    expect(formatRelative('2026-12-01T09:00:00Z', now)).toBe('3 godziny temu');
    expect(formatRelative('2026-12-01T11:59:40Z', now)).toBe('przed chwilą');
    expect(formatRelative(null, now)).toBe('—');
  });

  it('shows only the day for items dated at midnight, without shifting it', () => {
    expect(formatPostedAt('2026-11-30T00:00:00Z')).toBe('30 listopada 2026');
    expect(formatPostedAt('2026-11-30T00:00:00+00:00')).toBe('30 listopada 2026');
    expect(formatPostedAt('2026-11-30T00:00:00')).toBe('30 listopada 2026');
    expect(formatPostedAt('2026-07-01T00:00:00.000Z')).toBe('1 lipca 2026');
    // a real time, even one that is midnight in Warsaw, keeps date and time
    expect(formatPostedAt('2026-11-29T23:00:00Z')).toMatch(/30 lis 2026.*00:00/);
    expect(formatPostedAt('2026-11-30T08:15:00Z')).toMatch(/30 lis 2026.*09:15/);
    expect(formatPostedAt(null)).toBe('—');
  });

  it('says when a digest was updated by a later run', () => {
    const created = '2026-12-01T05:00:05Z';
    expect(digestUpdatedLabel(created, created)).toBeNull();
    expect(digestUpdatedLabel(created, '2026-12-01T05:00:40Z')).toBeNull(); // same run
    expect(digestUpdatedLabel(created, '2026-12-01T13:05:11Z')).toBe('Zaktualizowano 14:05');
    expect(digestUpdatedLabel(created, '2026-12-02T07:00:00Z')).toMatch(/^Zaktualizowano 2 gru 2026.*08:00$/);
    expect(digestUpdatedLabel('nonsense', created)).toBeNull();
  });

  it('splits the preprint marker off a journal name', () => {
    expect(splitPreprint('Pediatrics (preprint)')).toEqual({ author: 'Pediatrics', preprint: true });
    expect(splitPreprint('medRxiv (Preprint) ')).toEqual({ author: 'medRxiv', preprint: true });
    expect(splitPreprint('The Lancet')).toEqual({ author: 'The Lancet', preprint: false });
    expect(splitPreprint(null)).toEqual({ author: null, preprint: false });
  });

  it('makes long, encoded URLs readable', () => {
    const search = 'https://pubmed.ncbi.nlm.nih.gov/?term=%28%22screen+time%22%5BTitle%5D%29+AND+child*';
    expect(displayUrl(search, 200)).toEqual({ text: 'pubmed.ncbi.nlm.nih.gov/?term=("screen time"[Title]) AND child*', full: 'pubmed.ncbi.nlm.nih.gov/?term=("screen time"[Title]) AND child*' });
    const short = displayUrl(search, 30);
    expect(short.text).toHaveLength(30);
    expect(short.text.endsWith('…')).toBe(true);
    expect(displayUrl('https://www.afterbabel.com/').text).toBe('afterbabel.com');
    expect(displayUrl('https://example.org/100%-sure').text).toBe('example.org/100%-sure');
  });

  it('formats rates', () => {
    expect(formatPercent(0.954)).toBe('95%');
    expect(formatPercent(1)).toBe('100%');
    expect(formatPercent(null)).toBe('—');
  });
});

describe('path params', () => {
  it('reads the digest date', () => {
    expect(digestDateParam(['harcerz', 'digests', '2026-11-30'])).toBe('2026-11-30');
    expect(digestDateParam(['harcerz', 'digests', '2026-13-01'])).toBeNull();
    expect(digestDateParam(['harcerz', 'digests', 'nonsense'])).toBeNull();
    expect(digestDateParam(['harcerz', 'digests'])).toBeNull();
    expect(digestDateParam(['harcerz', 'digests', '2026-11-30', 'x'])).toBeNull();
    expect(digestDateParam(undefined)).toBeNull();
  });

  it('reads the account id', () => {
    expect(accountIdParam(['harcerz', 'accounts', '42'])).toBe(42);
    expect(accountIdParam(['harcerz', 'accounts', '0'])).toBeNull();
    expect(accountIdParam(['harcerz', 'accounts', 'abc'])).toBeNull();
    expect(accountIdParam(['harcerz', 'accounts', '1e3'])).toBeNull();
    expect(accountIdParam(['harcerz', 'accounts', '-1'])).toBeNull();
    expect(accountIdParam(['harcerz', 'accounts', '99999999999999999999'])).toBeNull();
  });
});

describe('query filters', () => {
  it('defaults items to selected and keeps valid filters', () => {
    expect(itemFilters({})).toEqual({ filters: { review_status: 'selected' }, status: 'selected' });
    expect(
      itemFilters({
        review_status: 'pending',
        category: ' research ',
        min_relevance: '8',
        since: '2026-11-01',
        until: '2026-11-30',
        account_id: '7',
        cursor: 'abc',
      }),
    ).toEqual({
      status: 'pending',
      filters: {
        review_status: 'pending',
        category: 'research',
        min_relevance: 8,
        since: '2026-11-01',
        until: '2026-11-30',
        account_id: 7,
        cursor: 'abc',
      },
    });
  });

  it('lifts the status filter for "all" and drops invalid values', () => {
    expect(itemFilters({ review_status: 'all' })).toEqual({ filters: {}, status: 'all' });
    expect(itemFilters({ review_status: 'approved', min_relevance: '11', since: 'yesterday', account_id: 'x', category: '' })).toEqual({
      filters: { review_status: 'selected' },
      status: 'selected',
    });
    expect(itemFilters({ review_status: ['rejected', 'pending'] }).status).toBe('rejected');
  });

  it('parses account and proposal filters', () => {
    expect(accountFilters({ status: 'paused', source: 'seed' })).toEqual({ status: 'paused', source: 'seed' });
    expect(accountFilters({ status: 'archived' })).toEqual({});
    expect(accountFilters({ platform: 'research' })).toEqual({ platform: 'research' });
    expect(accountFilters({ platform: 'myspace' })).toEqual({});
    expect(proposalFilters({})).toEqual({ status: 'pending' });
    expect(proposalFilters({ status: 'all', kind: 'remove' })).toEqual({ status: 'all', kind: 'remove' });
    expect(proposalFilters({ status: 'nope', kind: 'nope' })).toEqual({ status: 'pending' });
  });
});

describe('hrefWith', () => {
  const path = '/admin/harcerz/items';

  it('changes one parameter and keeps the others', () => {
    expect(hrefWith(path, { review_status: 'pending', category: 'research' }, { category: 'x' })).toBe(
      `${path}?review_status=pending&category=x`,
    );
  });

  it('removes a parameter with null and drops the cursor when a filter changes', () => {
    expect(hrefWith(path, { status: 'active', cursor: 'abc' }, { status: null })).toBe(path);
  });

  it('keeps the other filters when moving to the next page', () => {
    expect(hrefWith(path, { status: 'active', cursor: 'old' }, { cursor: 'n/e+w' })).toBe(`${path}?status=active&cursor=n%2Fe%2Bw`);
  });
});

describe('plural', () => {
  it('picks Polish plural forms', () => {
    expect([1, 2, 4, 5, 12, 22, 25, 0].map((n) => plural(n, PUBLICATIONS))).toEqual([
      '1 publikacja',
      '2 publikacje',
      '4 publikacje',
      '5 publikacji',
      '12 publikacji',
      '22 publikacje',
      '25 publikacji',
      '0 publikacji',
    ]);
  });
});

describe('evidence', () => {
  it('reads a discovery record and its example posts', () => {
    const [add] = proposalPage.data;
    const d = discovery(add.evidence);
    expect(d).toMatchObject({ score: 3.5, mentions: 2, selectedMentions: 1, verdict: 'candidate', posts: 12, relevantPosts: 2 });
    expect(d.searchQueries).toEqual(['tekst 1']);
    expect(d.examples).toHaveLength(2);
    expect(d.examples[0]).toMatchObject({ relevance: 9, excerpt: 'tekst 3' });
    expect(otherKeys(add.evidence, DISCOVERY_KEYS)).toEqual({});
    expect(d.site).toBeUndefined(); // a Facebook proposal has no site profile
  });

  it("reads a website's profile", () => {
    const website = proposalPage.data[3];
    expect(discovery(website.evidence).site).toEqual({
      name: 'tekst 9',
      kind: 'research',
      language: 'pl',
      topics: 'tekst 10',
      regular: true,
      reason: 'tekst 11',
    });
    expect(discovery({ check: { site: { name: null, regular: 'yes' } } }).site).toEqual({ regular: false });
  });

  it('reads removal evidence', () => {
    const remove = proposalPage.data[1];
    expect(removalEvidence(remove.evidence)).toMatchObject({ checks: 20, okRate: 0.95, selected: 0, rejected: 6, windowDays: 28 });
    expect(otherKeys(remove.evidence, REMOVAL_KEYS)).toEqual({});
  });

  it('tolerates missing and oddly shaped data', () => {
    expect(discovery(null)).toEqual({ mentionedIn: [], searchQueries: [], examples: [] });
    expect(discovery({ found_via: 'x', check: { examples: [null, 1, { url: 5 }] } }).examples).toEqual([{}]);
    expect(removalEvidence({ checks: '20', ok_rate: NaN })).toEqual({});
    expect(otherKeys({ checks: 1, extra: true }, REMOVAL_KEYS)).toEqual({ extra: true });
  });

  it('reads digest stats when present', () => {
    expect(digestStats({ accounts_ok: 3, accounts_failed: 0, relevant_items: 1 })).toMatchObject({ accountsOk: 3, accountsFailed: 0, relevantItems: 1 });
    expect(digestStats({ test: true })).toEqual({});
  });
});
