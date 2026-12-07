// The harcerz-api /v1 contract (harcerz-zwiadowca: src/harcerz_zwiadowca/api_schemas.py is the source of truth).
// Each schema mirrors the OpenAPI schema of the same name; types.test.ts checks them against __fixtures__/openapi.json.
// Object schemas strip unknown keys instead of failing, because /v1 only ever gains fields.
// Dates stay ISO strings so the data can be passed from server to client components as it is.
import { z } from 'zod';

// ---------------------------------------------------------------- enums

export const REVIEW_STATUSES = ['pending', 'selected', 'rejected'] as const;
export const ACCOUNT_STATUSES = ['active', 'paused', 'candidate', 'screened_out', 'rejected', 'removed'] as const;
/** The statuses an editor may set by hand (AccountEdit). The others are reached through proposals. */
export const MANUAL_ACCOUNT_STATUSES = ['active', 'paused', 'removed'] as const;
export const ACCOUNT_SOURCES = ['seed', 'manual', 'discovered'] as const;
export const CHECK_STATUSES = ['ok', 'blocked', 'error'] as const;
export const PROPOSAL_KINDS = ['add', 'remove'] as const;
export const PROPOSAL_STATUSES = ['pending', 'accepted', 'dismissed'] as const;
/** Known proposal reasons. `reason` itself is a plain string so a new reason doesn't break parsing. */
export const PROPOSAL_REASONS = ['discovered', 'failing', 'inactive', 'no_relevant_posts', 'not_selected'] as const;
/** Platforms the API knows today. Read schemas keep `platform` a plain string, so a new platform doesn't break parsing. */
export const PLATFORMS = ['facebook', 'web', 'research'] as const;

export const reviewStatus = z.enum(REVIEW_STATUSES);
export const accountStatus = z.enum(ACCOUNT_STATUSES);
export const manualAccountStatus = z.enum(MANUAL_ACCOUNT_STATUSES);
export const accountSource = z.enum(ACCOUNT_SOURCES);
export const checkStatus = z.enum(CHECK_STATUSES);
export const proposalKind = z.enum(PROPOSAL_KINDS);
export const proposalStatus = z.enum(PROPOSAL_STATUSES);
export const platform = z.enum(PLATFORMS);

export type ReviewStatus = z.infer<typeof reviewStatus>;
export type AccountStatus = z.infer<typeof accountStatus>;
export type ManualAccountStatus = z.infer<typeof manualAccountStatus>;
export type AccountSource = z.infer<typeof accountSource>;
export type ProposalKind = z.infer<typeof proposalKind>;
export type ProposalStatus = z.infer<typeof proposalStatus>;
export type Platform = z.infer<typeof platform>;

// ---------------------------------------------------------------- building blocks

const date = z.iso.date();
const dateTime = z.iso.datetime({ offset: true, local: true });
/** Free-form JSON objects (stats, ideas, evidence, discovery): the UI reads the keys it knows. */
const jsonObject = z.record(z.string(), z.unknown());

/** A page of a list endpoint. `next_cursor` is opaque: pass it back unchanged. */
export const page = <T extends z.ZodType>(item: T) => z.object({ data: z.array(item), next_cursor: z.string().nullable() });

export const reviewCountsSchema = z.object({
  pending: z.number().int(),
  selected: z.number().int(),
  rejected: z.number().int(),
});

// ---------------------------------------------------------------- summary

export const pendingProposalsSchema = z.object({ add: z.number().int(), remove: z.number().int() });

export const latestDigestSchema = z.object({
  id: z.number().int(),
  digest_date: date,
  headline: z.string().nullable(),
  langsmith_trace_url: z.string().nullable(),
});

export const summarySchema = z.object({
  /** Pending items in digests from the review window only (digest_date >= pending_since). */
  pending_items: z.number().int(),
  review_window_days: z.number().int(),
  /** First digest date counted in pending_items; pass it as `since` to list the same items. */
  pending_since: date,
  pending_proposals: pendingProposalsSchema,
  latest_digest: latestDigestSchema.nullable(),
});

// ---------------------------------------------------------------- items and digests

export const itemSchema = z.object({
  id: z.number().int(),
  digest_id: z.number().int(),
  digest_date: date,
  account_id: z.number().int().nullable(),
  account_name: z.string().nullable(),
  platform: z.string(),
  author: z.string().nullable(),
  url: z.string(),
  posted_at: dateTime.nullable(),
  excerpt: z.string().nullable(),
  category: z.string().nullable(),
  relevance: z.number().int().nullable(),
  story_title: z.string().nullable(),
  review_status: reviewStatus,
  reviewed_at: dateTime.nullable(),
});

/** A story with its items. The last story has title null: items that match no story. */
export const storySchema = z.object({
  title: z.string().nullable(),
  summary: z.string().nullish(),
  category: z.string().nullish(),
  is_follow_up: z.boolean().default(false),
  items: z.array(itemSchema),
});

export const digestSummarySchema = z.object({
  id: z.number().int(),
  digest_date: date,
  headline: z.string().nullable(),
  counts: reviewCountsSchema,
  stats: jsonObject,
  langsmith_trace_url: z.string().nullable(),
});

export const digestSchema = z.object({
  id: z.number().int(),
  digest_date: date,
  headline: z.string().nullable(),
  summary: z.string().nullable(),
  stories: z.array(storySchema),
  ideas: z.array(jsonObject),
  stats: jsonObject,
  langsmith_trace_url: z.string().nullable(),
  counts: reviewCountsSchema,
  created_at: dateTime,
  updated_at: dateTime,
});

export const digestPageSchema = page(digestSummarySchema);
export const itemPageSchema = page(itemSchema);

/** Ids that don't exist (e.g. a wrong id) are in `missing`. */
export const bulkReviewResultSchema = z.object({
  updated: z.array(z.number().int()),
  missing: z.array(z.number().int()),
});

// ---------------------------------------------------------------- accounts

export const performanceSchema = z.object({
  checks: z.number().int(),
  ok_checks: z.number().int(),
  ok_rate: z.number().nullable(),
  failed_in_a_row: z.number().int(),
  new_posts: z.number().int(),
  relevant_posts: z.number().int(),
  digest_items: z.number().int(),
  selected: z.number().int(),
  rejected: z.number().int(),
  last_checked_at: dateTime.nullable(),
});

export const pendingProposalRefSchema = z.object({ id: z.number().int(), kind: proposalKind });

const accountFields = {
  id: z.number().int(),
  platform: z.string(),
  url: z.string(),
  name: z.string().nullable(),
  note: z.string().nullable(),
  status: accountStatus,
  source: accountSource,
  discovery: jsonObject.nullable(),
  added_at: dateTime,
  status_changed_at: dateTime,
  performance: performanceSchema,
  /** What the next clean-up would propose for an active account. */
  at_risk_reason: z.string().nullable(),
  pending_proposal: pendingProposalRefSchema.nullable(),
};

export const accountSchema = z.object(accountFields);

export const accountCheckSchema = z.object({
  checked_at: dateTime,
  status: checkStatus,
  new_posts: z.number().int(),
  relevant_posts: z.number().int(),
  digest_items: z.number().int(),
});

// ---------------------------------------------------------------- proposals

export const proposalAccountSchema = z.object({
  id: z.number().int(),
  platform: z.string(),
  url: z.string(),
  name: z.string().nullable(),
  status: accountStatus,
});

/** The account status after accepting or dismissing (null: unchanged). */
export const outcomeSchema = z.object({
  accept: accountStatus.nullable(),
  dismiss: accountStatus.nullable(),
});

export const proposalSchema = z.object({
  id: z.number().int(),
  kind: proposalKind,
  reason: z.string(),
  evidence: jsonObject,
  status: proposalStatus,
  created_at: dateTime,
  decided_at: dateTime.nullable(),
  account: proposalAccountSchema,
  outcome: outcomeSchema,
});

export const accountDetailSchema = z.object({
  ...accountFields,
  /** Checks in the review window, newest first. */
  checks: z.array(accountCheckSchema),
  /** The account's latest digest items. */
  items: z.array(itemSchema),
  /** All proposals for the account, newest first. */
  proposals: z.array(proposalSchema),
});

export const accountPageSchema = page(accountSchema);
export const proposalPageSchema = page(proposalSchema);

// ---------------------------------------------------------------- error bodies

export const conflictSchema = z.object({ detail: z.string() });
/** 409 on POST /v1/accounts: the account already exists (restore it with PATCH). */
export const accountConflictSchema = z.object({ detail: z.string(), account: accountSchema });
/** 409 on PATCH /v1/accounts/{id}: a pending proposal decides the status. */
export const proposalConflictSchema = z.object({ detail: z.string(), proposal: pendingProposalRefSchema });

// ---------------------------------------------------------------- request bodies

export const BULK_REVIEW_MAX = 200;

export const itemReviewSchema = z.object({ review_status: reviewStatus });

export const bulkReviewSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1).max(BULK_REVIEW_MAX),
  review_status: reviewStatus,
});

export const decisionSchema = z.object({ accept: z.boolean() });

/** Without `platform` the API takes it from the URL (facebook.com -> facebook, PubMed / OpenAlex -> research, other sites -> web). */
export const newAccountSchema = z.object({
  platform: platform.nullish(),
  url: z.string().trim().min(1, 'Podaj adres źródła').max(500, 'Adres: maksymalnie 500 znaków'),
  name: z.string().trim().max(200, 'Nazwa: maksymalnie 200 znaków').nullish(),
  note: z.string().trim().max(2000, 'Notatka: maksymalnie 2000 znaków').nullish(),
});

/** Omitted fields stay as they are; "" clears name or note. */
export const accountEditSchema = z.object({
  status: manualAccountStatus.nullish(),
  name: z.string().trim().max(200, 'Nazwa: maksymalnie 200 znaków').nullish(),
  note: z.string().trim().max(2000, 'Notatka: maksymalnie 2000 znaków').nullish(),
});

// ---------------------------------------------------------------- inferred types

export type ReviewCounts = z.infer<typeof reviewCountsSchema>;
export type Summary = z.infer<typeof summarySchema>;
export type Item = z.infer<typeof itemSchema>;
export type Story = z.infer<typeof storySchema>;
export type DigestSummary = z.infer<typeof digestSummarySchema>;
export type Digest = z.infer<typeof digestSchema>;
export type BulkReviewResult = z.infer<typeof bulkReviewResultSchema>;
export type Performance = z.infer<typeof performanceSchema>;
export type Account = z.infer<typeof accountSchema>;
export type AccountCheck = z.infer<typeof accountCheckSchema>;
export type AccountDetail = z.infer<typeof accountDetailSchema>;
export type Proposal = z.infer<typeof proposalSchema>;
export type Outcome = z.infer<typeof outcomeSchema>;
export type Page<T> = { data: T[]; next_cursor: string | null };
export type AccountConflict = z.infer<typeof accountConflictSchema>;
export type ProposalConflict = z.infer<typeof proposalConflictSchema>;
export type NewAccount = z.infer<typeof newAccountSchema>;
export type AccountEdit = z.infer<typeof accountEditSchema>;
