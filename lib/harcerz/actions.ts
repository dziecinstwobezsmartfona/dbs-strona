'use server';
// Server actions of the Harcerz panel. Each one is a public POST endpoint, so each checks the session and role
// itself. They never throw (a thrown error would replace the admin page with an error boundary): they return
// an ActionResult the UI turns into a toast. `refresh()` re-renders the current page in the same response.
import config from '@payload-config';
import { refresh } from 'next/cache';
import { headers } from 'next/headers';
import { getPayload } from 'payload';
import { z } from 'zod';
import { checkRole } from '@/collections/users/access/checkRole';
import * as client from './client';
import type { HarcerzError, HarcerzErrorKind } from './client';
import { ACTION_MESSAGES, PROBLEM_MESSAGES } from './messages';
import { getSummaryCached, invalidateSummary } from './summaryCache';
import {
  BULK_REVIEW_MAX,
  accountEditSchema,
  newAccountSchema,
  reviewStatus,
  type AccountStatus,
  type ReviewStatus,
} from './types';

export type ActionErrorKind = HarcerzErrorKind | 'forbidden' | 'invalid_input';
export type ActionFailure = { ok: false; kind: ActionErrorKind; message: string };
export type ActionResult<T extends object = object> = ({ ok: true } & T) | ActionFailure;

/** The most ids one reviewItems call accepts; the API takes 200 per request, so they are sent in chunks. */
const MAX_IDS = 1000;

const fail = (kind: ActionErrorKind, message: string): ActionFailure => ({ ok: false, kind, message });
const apiFailure = (error: HarcerzError<unknown>, message?: string): ActionFailure =>
  fail(error.kind, message ?? PROBLEM_MESSAGES[error.kind]);

/** The logged-in editor or admin (their email goes to the API as X-Actor), or a failure for anyone else. */
async function editor(): Promise<{ actor: string } | ActionFailure> {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  if (!user || !checkRole(['admin', 'editor'], user)) return fail('forbidden', ACTION_MESSAGES.forbidden);
  return { actor: user.email };
}

const isFailure = (value: object): value is ActionFailure => 'ok' in value && value.ok === false;

/** After a change that moves the to-do counts: drop the cached summary, then re-render the page. */
function countsChanged() {
  invalidateSummary();
  refresh();
}

const idSchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

// ---------------------------------------------------------------- to-do counts (nav badge)

export type HarcerzCounts = { pendingItems: number; pendingProposals: number };

/** The counts behind the nav badge, for any logged-in user; null when logged out or the API can't say. */
export async function getHarcerzCounts(): Promise<HarcerzCounts | null> {
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: await headers() });
  if (!user) return null;
  const result = await getSummaryCached();
  if (!result.ok) return null;
  const { pending_items, pending_proposals } = result.data;
  return { pendingItems: pending_items, pendingProposals: pending_proposals.add + pending_proposals.remove };
}

// ---------------------------------------------------------------- item verdicts

const reviewInput = z.object({ ids: z.array(idSchema).min(1).max(MAX_IDS), status: reviewStatus });

/**
 * Sets the verdict on items. One id uses PATCH (a 404 is a failure: a wrong id), more go in chunks of 200, where ids
 * that don't exist are counted in `missing` rather than failing the rest. Item ids are stable across same-day runs.
 */
export async function reviewItems(
  ids: number[],
  status: ReviewStatus,
): Promise<ActionResult<{ updated: number; missing: number }>> {
  const input = reviewInput.safeParse({ ids: [...new Set(ids)], status });
  if (!input.success) return fail('invalid_input', ACTION_MESSAGES.invalidInput);
  const who = await editor();
  if (isFailure(who)) return who;

  let updated = 0;
  let missing = 0;
  const { ids: unique } = input.data;

  if (unique.length === 1) {
    const result = await client.reviewItem(unique[0], status, who.actor);
    if (!result.ok) return apiFailure(result, result.kind === 'not_found' ? ACTION_MESSAGES.itemNotFound : undefined);
    updated = 1;
  } else {
    for (let start = 0; start < unique.length; start += BULK_REVIEW_MAX) {
      const result = await client.reviewItems(unique.slice(start, start + BULK_REVIEW_MAX), status, who.actor);
      if (!result.ok) {
        if (updated + missing === 0) return apiFailure(result);
        countsChanged(); // earlier chunks were saved: show them
        return apiFailure(result, `${PROBLEM_MESSAGES[result.kind]} ${ACTION_MESSAGES.partiallySaved}`);
      }
      updated += result.data.updated.length;
      missing += result.data.missing.length;
    }
  }

  countsChanged();
  return { ok: true, updated, missing };
}

// ---------------------------------------------------------------- proposals (UI in Step 4)

/** Accepts or dismisses a pending proposal. Returns the account's status afterwards. */
export async function decideProposal(id: number, accept: boolean): Promise<ActionResult<{ accountStatus: AccountStatus }>> {
  if (!idSchema.safeParse(id).success || typeof accept !== 'boolean') return fail('invalid_input', ACTION_MESSAGES.invalidInput);
  const who = await editor();
  if (isFailure(who)) return who;

  const result = await client.decideProposal(id, accept, who.actor);
  if (!result.ok) {
    if (result.kind === 'conflict' || result.kind === 'not_found') {
      countsChanged(); // someone else decided it, or it's gone: show the current state
      return apiFailure(result, result.kind === 'conflict' ? ACTION_MESSAGES.proposalDecided : ACTION_MESSAGES.proposalNotFound);
    }
    return apiFailure(result);
  }
  countsChanged();
  return { ok: true, accountStatus: result.data.account.status };
}

// ---------------------------------------------------------------- accounts (UI in Step 4)

/** Changes an account's status (active / paused / removed), name or note. */
export async function updateAccount(id: number, edit: z.input<typeof accountEditSchema>): Promise<ActionResult<{ status: AccountStatus }>> {
  const input = accountEditSchema.safeParse(edit);
  if (!idSchema.safeParse(id).success || !input.success) return fail('invalid_input', ACTION_MESSAGES.invalidInput);
  const who = await editor();
  if (isFailure(who)) return who;

  const result = await client.updateAccount(id, input.data, who.actor);
  if (!result.ok) {
    if (result.kind === 'conflict') return apiFailure(result, ACTION_MESSAGES.accountPendingProposal);
    if (result.kind === 'not_found') return apiFailure(result, ACTION_MESSAGES.accountNotFound);
    return apiFailure(result);
  }
  refresh();
  return { ok: true, status: result.data.status };
}

export type ExistingAccount = { id: number; url: string; name: string | null; status: AccountStatus };
/** The account as stored: the API normalizes the URL and picks the platform when none was given. */
export type CreatedAccount = { accountId: number; url: string; platform: string };

/**
 * Adds an account by hand (Facebook page, website or research search). If it already exists, the failure carries
 * it, so the UI can offer to restore it. A 422 carries the API's reason (e.g. a news portal it won't follow).
 */
export async function createAccount(
  input: z.input<typeof newAccountSchema>,
): Promise<ActionResult<CreatedAccount> | (ActionFailure & { existing: ExistingAccount })> {
  const parsed = newAccountSchema.safeParse(input);
  if (!parsed.success) return fail('invalid_input', parsed.error.issues[0]?.message ?? ACTION_MESSAGES.invalidInput);
  const who = await editor();
  if (isFailure(who)) return who;

  const result = await client.createAccount(parsed.data, who.actor);
  if (!result.ok) {
    const existing = result.conflict?.account;
    if (result.kind === 'conflict' && existing) {
      const { id, url, name, status } = existing;
      return { ...apiFailure(result, ACTION_MESSAGES.accountExists), existing: { id, url, name, status } };
    }
    if (result.status === 422) {
      // FastAPI's own validation errors send `detail` as a list, not a string: no reason to show then
      return apiFailure(result, result.detail ? `${ACTION_MESSAGES.accountRejected} ${result.detail}` : ACTION_MESSAGES.invalidInput);
    }
    return apiFailure(result);
  }
  refresh();
  return { ok: true, accountId: result.data.id, url: result.data.url, platform: result.data.platform };
}
