// URL input of the Harcerz admin views -> client filters. Invalid values are dropped, never an error:
// a hand-edited URL must not break the page. Path parameters come as raw segments (Payload doesn't extract them).
import { z } from 'zod';
import type { AccountFilters, ItemFilters, ProposalFilters } from './client';
import { accountSource, accountStatus, platform, proposalKind, reviewStatus, type ReviewStatus } from './types';

export type SearchParams = Record<string, string | string[] | undefined> | undefined;

/** The first value of a query parameter, trimmed; '' and missing are undefined. */
export function first(searchParams: SearchParams, key: string): string | undefined {
  const raw = searchParams?.[key];
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  return value ? value : undefined;
}

const isoDay = z.iso.date();
const positiveInt = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);

/** Parses `value` with `schema`; undefined when missing or invalid. */
function parse<T>(schema: z.ZodType<T>, value: string | undefined): T | undefined {
  if (value === undefined) return undefined;
  const result = schema.safeParse(value);
  return result.success ? result.data : undefined;
}

// ---------------------------------------------------------------- path segments

/** /harcerz/digests/:date -> 'YYYY-MM-DD', or null for anything else (the view answers 404). */
export function digestDateParam(segments: string[] | undefined): string | null {
  const [, , date, ...rest] = segments ?? [];
  return rest.length === 0 ? (parse(isoDay, date) ?? null) : null;
}

/** /harcerz/accounts/:id -> a positive integer, or null for anything else (the view answers 404). */
export function accountIdParam(segments: string[] | undefined): number | null {
  const [, , id, ...rest] = segments ?? [];
  if (rest.length > 0 || !id || !/^\d+$/.test(id)) return null;
  return parse(positiveInt, id) ?? null;
}

// ---------------------------------------------------------------- query strings

/** Do przetworzenia lists selected items unless the URL says otherwise; 'all' lifts the status filter. */
export const DEFAULT_ITEM_STATUS: ReviewStatus = 'selected';

export type ItemStatusChoice = ReviewStatus | 'all';

export function itemFilters(searchParams: SearchParams): { filters: ItemFilters; status: ItemStatusChoice } {
  const rawStatus = first(searchParams, 'review_status');
  const status: ItemStatusChoice = rawStatus === 'all' ? 'all' : (parse(reviewStatus, rawStatus) ?? DEFAULT_ITEM_STATUS);
  const filters: ItemFilters = {
    review_status: status === 'all' ? undefined : status,
    category: first(searchParams, 'category')?.slice(0, 100),
    min_relevance: parse(z.coerce.number().int().min(0).max(10), first(searchParams, 'min_relevance')),
    since: parse(isoDay, first(searchParams, 'since')),
    until: parse(isoDay, first(searchParams, 'until')),
    account_id: parse(positiveInt, first(searchParams, 'account_id')),
    digest_id: parse(positiveInt, first(searchParams, 'digest_id')),
    cursor: first(searchParams, 'cursor'),
  };
  return { filters: compact(filters), status };
}

export function accountFilters(searchParams: SearchParams): AccountFilters {
  return compact({
    status: parse(accountStatus, first(searchParams, 'status')),
    source: parse(accountSource, first(searchParams, 'source')),
    platform: parse(platform, first(searchParams, 'platform')),
    cursor: first(searchParams, 'cursor'),
  });
}

/** Propozycje: pending by default; 'all' shows the history. */
export function proposalFilters(searchParams: SearchParams): ProposalFilters {
  const rawStatus = first(searchParams, 'status');
  return compact({
    kind: parse(proposalKind, first(searchParams, 'kind')),
    status: rawStatus === 'all' ? 'all' : (parse(z.enum(['pending', 'accepted', 'dismissed']), rawStatus) ?? 'pending'),
    cursor: first(searchParams, 'cursor'),
  });
}

export function pagingParams(searchParams: SearchParams): { cursor?: string } {
  return compact({ cursor: first(searchParams, 'cursor') });
}

/** Drops undefined values, so filters compare and serialise cleanly. */
function compact<T extends object>(object: T): T {
  return Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined)) as T;
}

/**
 * A link to the current view with some query parameters changed: `null` removes one. Changing a filter
 * also drops `cursor`, because a cursor only makes sense for the filters it came from.
 */
export function hrefWith(path: string, searchParams: SearchParams, changes: Record<string, string | number | null>): string {
  const params = new URLSearchParams();
  for (const [key, raw] of Object.entries(searchParams ?? {})) {
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (value) params.set(key, value);
  }
  if (!('cursor' in changes)) params.delete('cursor');
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === '') params.delete(key);
    else params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}
