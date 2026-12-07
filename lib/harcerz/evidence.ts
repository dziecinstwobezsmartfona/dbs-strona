// Reads the free-form JSON the agent stores with proposals and discovered accounts, defensively:
// a missing or differently shaped key gives undefined, never an exception.
// Shapes (harcerz-zwiadowca): review.py `discovery_record()` for 'add' proposals and accounts.discovery;
// stats.account_performance() + window_days/since for 'remove' proposals.

const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
const num = (value: unknown): number | undefined => (typeof value === 'number' && Number.isFinite(value) ? value : undefined);
const str = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);

export type ExamplePost = { url?: string; relevance?: number; reason?: string; excerpt?: string };

/** A website's profile from the discovery check (`check.site`); absent for Facebook. */
export type SiteProfile = {
  name?: string;
  kind?: string;
  language?: string;
  topics?: string;
  regular: boolean;
  reason?: string;
};

export type Discovery = {
  checkedOn?: string;
  score?: number;
  mentions?: number;
  selectedMentions?: number;
  mentionedIn: string[];
  searchQueries: string[];
  verdict?: string;
  posts?: number;
  relevantPosts?: number;
  maxRelevance?: number;
  latestPost?: string;
  examples: ExamplePost[];
  site?: SiteProfile;
};

/** Keys `discovery()` reads, so the rest can be shown generically. */
export const DISCOVERY_KEYS = ['checked_on', 'score', 'found_via', 'check'];

export function discovery(data: unknown): Discovery {
  const d = record(data) ?? {};
  const via = record(d.found_via) ?? {};
  const check = record(d.check) ?? {};
  const examples = Array.isArray(check.examples) ? check.examples : [];
  const site = record(check.site);
  return {
    checkedOn: str(d.checked_on),
    score: num(d.score),
    mentions: num(via.mentions),
    selectedMentions: num(via.selected_mentions),
    mentionedIn: strings(via.mentioned_in),
    searchQueries: strings(via.search_queries),
    verdict: str(check.verdict),
    posts: num(check.posts),
    relevantPosts: num(check.relevant_posts),
    maxRelevance: num(check.max_relevance),
    latestPost: str(check.latest_post),
    examples: examples.map(record).filter((e) => e !== undefined).map((e) => ({
      url: str(e.url),
      relevance: num(e.relevance),
      reason: str(e.reason),
      excerpt: str(e.excerpt),
    })),
    ...(site && {
      site: {
        name: str(site.name),
        kind: str(site.kind),
        language: str(site.language),
        topics: str(site.topics),
        regular: site.regular === true,
        reason: str(site.reason),
      },
    }),
  };
}

export type RemovalEvidence = {
  checks?: number;
  okChecks?: number;
  okRate?: number;
  failedInARow?: number;
  newPosts?: number;
  relevantPosts?: number;
  digestItems?: number;
  selected?: number;
  rejected?: number;
  lastCheckedAt?: string;
  windowDays?: number;
  since?: string;
};

/** Keys `removalEvidence()` reads. */
export const REMOVAL_KEYS = [
  'checks',
  'ok_checks',
  'ok_rate',
  'failed_in_a_row',
  'new_posts',
  'relevant_posts',
  'digest_items',
  'selected',
  'rejected',
  'last_checked_at',
  'window_days',
  'since',
];

export function removalEvidence(data: unknown): RemovalEvidence {
  const e = record(data) ?? {};
  return {
    checks: num(e.checks),
    okChecks: num(e.ok_checks),
    okRate: num(e.ok_rate),
    failedInARow: num(e.failed_in_a_row),
    newPosts: num(e.new_posts),
    relevantPosts: num(e.relevant_posts),
    digestItems: num(e.digest_items),
    selected: num(e.selected),
    rejected: num(e.rejected),
    lastCheckedAt: str(e.last_checked_at),
    windowDays: num(e.window_days),
    since: str(e.since),
  };
}

/** The keys of `data` not in `known`, for a generic "other details" view. */
export function otherKeys(data: unknown, known: string[]): Record<string, unknown> {
  return Object.fromEntries(Object.entries(record(data) ?? {}).filter(([key]) => !known.includes(key)));
}

/** A few headline numbers from a digest's `stats`, when the agent recorded them. */
export function digestStats(stats: unknown) {
  const s = record(stats) ?? {};
  return {
    accountsOk: num(s.accounts_ok),
    accountsFailed: num(s.accounts_failed),
    postsExtracted: num(s.posts_extracted),
    relevantItems: num(s.relevant_items),
    newItems: num(s.new_items),
  };
}
