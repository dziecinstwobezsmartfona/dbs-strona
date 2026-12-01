// Server-only client for harcerz-api (/v1). The token never leaves the server.
// Every function returns a result instead of throwing, so views and actions can branch on `kind`:
// a missing or failing API must never crash the admin panel.
import 'server-only';
import type { z } from 'zod';
import { errorSummary } from '../log';
import {
  accountConflictSchema,
  accountDetailSchema,
  accountPageSchema,
  accountSchema,
  bulkReviewResultSchema,
  digestPageSchema,
  digestSchema,
  itemPageSchema,
  itemSchema,
  proposalConflictSchema,
  proposalPageSchema,
  proposalSchema,
  summarySchema,
  type AccountEdit,
  type AccountSource,
  type AccountStatus,
  type NewAccount,
  type ProposalKind,
  type ProposalStatus,
  type ReviewStatus,
} from './types';

export const HARCERZ_TIMEOUT_MS = 10_000;
const MAX_ACTOR = 200;

export type HarcerzErrorKind =
  | 'not_configured' // HARCERZ_API_URL or HARCERZ_API_TOKEN is not set
  | 'unauthorized' // 401: unknown or missing token
  | 'read_only' // 403: the token is ro, the call writes
  | 'not_found' // 404: e.g. an item whose digest was replaced (reload)
  | 'conflict' // 409: see `conflict` for the endpoint's body
  | 'invalid' // 422, another 4xx, or a response that doesn't match the contract
  | 'unavailable'; // 5xx, timeout or network error

export type HarcerzError<C = never> = {
  ok: false;
  kind: HarcerzErrorKind;
  status?: number;
  /** The API's `detail` message, when it sent one as a string. */
  detail?: string;
  /** The parsed 409 body, for endpoints that send one. */
  conflict?: C;
};

export type HarcerzResult<T, C = never> = { ok: true; data: T } | HarcerzError<C>;

type QueryValue = string | number | null | undefined;

type RequestOptions<T extends z.ZodType, C extends z.ZodType | undefined> = {
  method?: 'GET' | 'POST' | 'PATCH';
  query?: Record<string, QueryValue>;
  body?: unknown;
  /** The editor's email, sent as X-Actor (logged by the API, not stored). */
  actor?: string | null;
  schema: T;
  conflictSchema?: C;
};

type Conflict<C> = C extends z.ZodType ? z.infer<C> : never;

function config(): { url: string; token: string } | null {
  const url = process.env.HARCERZ_API_URL?.trim();
  const token = process.env.HARCERZ_API_TOKEN?.trim();
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

/** Whether the panel has an API to talk to; views show a "not configured" banner otherwise. */
export function isHarcerzConfigured(): boolean {
  return config() !== null;
}

function queryString(query: Record<string, QueryValue> | undefined): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

function kindForStatus(status: number): HarcerzErrorKind {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'read_only';
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status >= 500) return 'unavailable';
  return 'invalid';
}

async function request<T extends z.ZodType, C extends z.ZodType | undefined = undefined>(
  path: string,
  { method = 'GET', query, body, actor, schema, conflictSchema }: RequestOptions<T, C>,
): Promise<HarcerzResult<z.infer<T>, Conflict<C>>> {
  const cfg = config();
  if (!cfg) return { ok: false, kind: 'not_configured' };

  const headers: Record<string, string> = { Authorization: `Bearer ${cfg.token}`, Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (actor) headers['X-Actor'] = actor.replace(/[\r\n]/g, '').slice(0, MAX_ACTOR);

  let response: Response;
  try {
    response = await fetch(`${cfg.url}${path}${queryString(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(HARCERZ_TIMEOUT_MS),
    });
  } catch (error) {
    console.error('harcerz-api unreachable:', method, path, errorSummary(error));
    return { ok: false, kind: 'unavailable' };
  }

  const json: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const kind = kindForStatus(response.status);
    const detail = typeof (json as { detail?: unknown })?.detail === 'string' ? (json as { detail: string }).detail : undefined;
    const error: HarcerzError<Conflict<C>> = { ok: false, kind, status: response.status, detail };
    if (kind === 'conflict' && conflictSchema) {
      const parsed = conflictSchema.safeParse(json);
      if (parsed.success) error.conflict = parsed.data as Conflict<C>;
    }
    // 404 and 409 are expected outcomes the UI handles; everything else is worth a log line
    if (kind !== 'not_found' && kind !== 'conflict') console.error('harcerz-api error:', method, path, response.status);
    return error;
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    // Log where the response differs, never the values (they can quote post excerpts)
    const where = parsed.error.issues.slice(0, 5).map((issue) => `${issue.path.join('.')}: ${issue.code}`);
    console.error('harcerz-api response does not match the contract:', method, path, where);
    return { ok: false, kind: 'invalid', status: response.status };
  }
  return { ok: true, data: parsed.data };
}

const id = (value: number) => encodeURIComponent(String(value));

// ---------------------------------------------------------------- reads

export type Paging = { limit?: number; cursor?: string | null };

export type ItemFilters = Paging & {
  review_status?: ReviewStatus;
  digest_id?: number;
  account_id?: number;
  category?: string;
  min_relevance?: number;
  /** Digest date from (inclusive), YYYY-MM-DD. */
  since?: string;
  /** Digest date to (inclusive), YYYY-MM-DD. */
  until?: string;
  /** Verdicts given at or after this ISO time; orders by verdict time, oldest first. */
  reviewed_since?: string;
};

export type AccountFilters = Paging & { status?: AccountStatus; platform?: string; source?: AccountSource };

export type ProposalFilters = Paging & { status?: ProposalStatus | 'all'; kind?: ProposalKind };

export const getSummary = () => request('/v1/summary', { schema: summarySchema });

export const listDigests = (paging: Paging = {}) => request('/v1/digests', { query: paging, schema: digestPageSchema });

/** `date` is YYYY-MM-DD. */
export const getDigestByDate = (date: string) =>
  request(`/v1/digests/by-date/${encodeURIComponent(date)}`, { schema: digestSchema });

export const listItems = (filters: ItemFilters = {}) => request('/v1/items', { query: filters, schema: itemPageSchema });

export const listAccounts = (filters: AccountFilters = {}) =>
  request('/v1/accounts', { query: filters, schema: accountPageSchema });

export const getAccount = (accountId: number) => request(`/v1/accounts/${id(accountId)}`, { schema: accountDetailSchema });

export const listProposals = (filters: ProposalFilters = {}) =>
  request('/v1/proposals', { query: filters, schema: proposalPageSchema });

// ---------------------------------------------------------------- writes (need an rw token)

/** 404: the item no longer exists (its digest was replaced): reload the digest. */
export const reviewItem = (itemId: number, reviewStatus: ReviewStatus, actor?: string | null) =>
  request(`/v1/items/${id(itemId)}`, { method: 'PATCH', body: { review_status: reviewStatus }, actor, schema: itemSchema });

/** Up to 200 ids. Ids that no longer exist come back in `missing`; that isn't an error. */
export const reviewItems = (ids: number[], reviewStatus: ReviewStatus, actor?: string | null) =>
  request('/v1/items/review', {
    method: 'POST',
    body: { ids, review_status: reviewStatus },
    actor,
    schema: bulkReviewResultSchema,
  });

/** 409: the proposal is no longer pending. */
export const decideProposal = (proposalId: number, accept: boolean, actor?: string | null) =>
  request(`/v1/proposals/${id(proposalId)}/decision`, { method: 'POST', body: { accept }, actor, schema: proposalSchema });

/** 409: the account already exists; `conflict.account` is the existing one (restore it with updateAccount). */
export const createAccount = (account: NewAccount, actor?: string | null) =>
  request('/v1/accounts', { method: 'POST', body: account, actor, schema: accountSchema, conflictSchema: accountConflictSchema });

/** 409: a pending proposal decides the status; `conflict.proposal` points to it. */
export const updateAccount = (accountId: number, edit: AccountEdit, actor?: string | null) =>
  request(`/v1/accounts/${id(accountId)}`, {
    method: 'PATCH',
    body: edit,
    actor,
    schema: accountSchema,
    conflictSchema: proposalConflictSchema,
  });
