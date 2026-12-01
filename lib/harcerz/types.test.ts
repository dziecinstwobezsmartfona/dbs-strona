// Real harcerz-api responses (captured from the deployed API, free text anonymised) parse with the zod schemas.
// proposal-page.json is hand-written from the evidence shapes in harcerz review.py and discovery.py, because there were
// no proposals to capture yet; replace it with a captured one when there are.
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import accountDetail from './__fixtures__/account-detail.json';
import accountPage from './__fixtures__/account-page.json';
import account from './__fixtures__/account.json';
import digestPage from './__fixtures__/digest-page.json';
import digest from './__fixtures__/digest.json';
import itemPage from './__fixtures__/item-page.json';
import proposalPage from './__fixtures__/proposal-page.json';
import summary from './__fixtures__/summary.json';
import {
  accountDetailSchema,
  accountEditSchema,
  accountPageSchema,
  accountSchema,
  bulkReviewSchema,
  digestPageSchema,
  digestSchema,
  itemPageSchema,
  newAccountSchema,
  proposalPageSchema,
  summarySchema,
} from './types';

const fixtures: [string, z.ZodType, unknown][] = [
  ['summary', summarySchema, summary],
  ['digest-page', digestPageSchema, digestPage],
  ['digest', digestSchema, digest],
  ['item-page', itemPageSchema, itemPage],
  ['account', accountSchema, account],
  ['account-page', accountPageSchema, accountPage],
  ['account-detail', accountDetailSchema, accountDetail],
  ['proposal-page', proposalPageSchema, proposalPage],
];

const omit = (object: object, key: string) => Object.fromEntries(Object.entries(object).filter(([k]) => k !== key));

describe('API responses', () => {
  it.each(fixtures)('%s parses', (_name, schema, fixture) => {
    const result = schema.safeParse(fixture);
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it('tolerates fields added to /v1 later (and drops them)', () => {
    const result = digestSchema.parse({ ...digest, new_field: 1, stories: digest.stories.map((s) => ({ ...s, extra: true })) });
    expect(result).not.toHaveProperty('new_field');
    expect(result.stories[0]).not.toHaveProperty('extra');
  });

  it('rejects a missing required field and an unknown enum value', () => {
    expect(digestSchema.safeParse(omit(digest, 'headline')).success).toBe(false);
    expect(accountSchema.safeParse({ ...account, status: 'archived' }).success).toBe(false);
  });

  it('keeps an unknown proposal reason', () => {
    const [proposal] = proposalPage.data;
    expect(proposal).toBeDefined();
    const result = proposalPageSchema.parse({ data: [{ ...proposal, reason: 'brand_new_reason' }], next_cursor: null });
    expect(result.data[0].reason).toBe('brand_new_reason');
  });

  it('defaults is_follow_up when a story leaves it out', () => {
    const story = omit(digest.stories[0], 'is_follow_up');
    expect(digestSchema.parse({ ...digest, stories: [story] }).stories[0].is_follow_up).toBe(false);
  });
});

describe('request bodies', () => {
  it('bulk review takes 1 to 200 ids', () => {
    const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
    expect(bulkReviewSchema.safeParse({ ids: ids(1), review_status: 'selected' }).success).toBe(true);
    expect(bulkReviewSchema.safeParse({ ids: ids(200), review_status: 'rejected' }).success).toBe(true);
    expect(bulkReviewSchema.safeParse({ ids: [], review_status: 'selected' }).success).toBe(false);
    expect(bulkReviewSchema.safeParse({ ids: ids(201), review_status: 'selected' }).success).toBe(false);
    expect(bulkReviewSchema.safeParse({ ids: [1.5], review_status: 'selected' }).success).toBe(false);
    expect(bulkReviewSchema.safeParse({ ids: [1], review_status: 'approved' }).success).toBe(false);
  });

  it('new account needs a URL of at most 500 characters', () => {
    expect(newAccountSchema.parse({ url: '  facebook.com/x  ', name: 'X' })).toEqual({ url: 'facebook.com/x', name: 'X' });
    expect(newAccountSchema.safeParse({ url: '   ' }).success).toBe(false);
    expect(newAccountSchema.safeParse({ url: 'x'.repeat(501) }).success).toBe(false);
    expect(newAccountSchema.safeParse({ url: 'facebook.com/x', name: 'x'.repeat(201) }).success).toBe(false);
    expect(newAccountSchema.safeParse({ url: 'facebook.com/x', platform: 'instagram' }).success).toBe(false);
  });

  it('new account takes an optional platform: left out, the API picks it from the URL', () => {
    expect(newAccountSchema.parse({ url: 'https://www.afterbabel.com/' })).toEqual({ url: 'https://www.afterbabel.com/' });
    expect(newAccountSchema.parse({ url: 'https://example.org/', platform: null }).platform).toBeNull();
    for (const platform of ['facebook', 'web', 'research']) {
      expect(newAccountSchema.safeParse({ url: 'https://example.org/', platform }).success).toBe(true);
    }
  });

  it('account edit allows only manual statuses and an empty string to clear', () => {
    expect(accountEditSchema.parse({ status: 'removed', note: '' })).toEqual({ status: 'removed', note: '' });
    expect(accountEditSchema.safeParse({ status: 'candidate' }).success).toBe(false);
    expect(accountEditSchema.safeParse({ note: 'x'.repeat(2001) }).success).toBe(false);
  });
});
