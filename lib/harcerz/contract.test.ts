// Drift check: the zod schemas in types.ts against the harcerz-api OpenAPI snapshot.
// When the API changes, refresh the snapshot and fix what this test reports:
//   curl -sf https://harcerz-api-production.up.railway.app/openapi.json | python3 -m json.tool --indent 2 > lib/harcerz/__fixtures__/openapi.json
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import openapi from './__fixtures__/openapi.json';
import * as t from './types';

type JsonSchema = {
  type?: string;
  enum?: unknown[];
  const?: unknown;
  anyOf?: JsonSchema[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
};

const components = openapi.components.schemas as Record<string, JsonSchema>;

/** OpenAPI schema name -> its zod counterpart. */
const mapped: Record<string, z.ZodObject> = {
  Summary: t.summarySchema,
  PendingProposals: t.pendingProposalsSchema,
  LatestDigest: t.latestDigestSchema,
  ReviewCounts: t.reviewCountsSchema,
  Item: t.itemSchema,
  ItemPage: t.itemPageSchema,
  Story: t.storySchema,
  DigestSummary: t.digestSummarySchema,
  DigestPage: t.digestPageSchema,
  Digest: t.digestSchema,
  BulkReviewResult: t.bulkReviewResultSchema,
  Performance: t.performanceSchema,
  PendingProposalRef: t.pendingProposalRefSchema,
  Account: t.accountSchema,
  AccountPage: t.accountPageSchema,
  AccountCheck: t.accountCheckSchema,
  AccountDetail: t.accountDetailSchema,
  ProposalAccount: t.proposalAccountSchema,
  Outcome: t.outcomeSchema,
  Proposal: t.proposalSchema,
  ProposalPage: t.proposalPageSchema,
  Conflict: t.conflictSchema,
  AccountConflict: t.accountConflictSchema,
  ProposalConflict: t.proposalConflictSchema,
  ItemReview: t.itemReviewSchema,
  BulkReview: t.bulkReviewSchema,
  Decision: t.decisionSchema,
  NewAccount: t.newAccountSchema,
  AccountEdit: t.accountEditSchema,
};

/** FastAPI's own error schemas: the client reads only `detail` from them. */
const unmapped = ['HTTPValidationError', 'ValidationError'];

/** The endpoints client.ts implements. A new endpoint in the API shows up here first. */
const implemented = [
  'GET /v1/summary',
  'GET /v1/digests',
  'GET /v1/digests/by-date/{digest_date}',
  'GET /v1/digests/{digest_id}',
  'GET /v1/items',
  'PATCH /v1/items/{item_id}',
  'POST /v1/items/review',
  'GET /v1/accounts',
  'POST /v1/accounts',
  'GET /v1/accounts/{account_id}',
  'PATCH /v1/accounts/{account_id}',
  'GET /v1/proposals',
  'POST /v1/proposals/{proposal_id}/decision',
];

const variants = (schema: JsonSchema): JsonSchema[] => schema.anyOf ?? [schema];
const isNullable = (schema: JsonSchema) => variants(schema).some((v) => v.type === 'null');
const allowedValues = (schema: JsonSchema): unknown[] | null => {
  const values = variants(schema).flatMap((v) => v.enum ?? (v.const !== undefined ? [v.const] : []));
  return values.length ? values : null;
};

describe('harcerz-api contract', () => {
  it('maps every OpenAPI schema to a zod schema', () => {
    const names = Object.keys(components).filter((name) => !unmapped.includes(name));
    expect(names.filter((name) => !(name in mapped))).toEqual([]);
    expect(Object.keys(mapped).filter((name) => !(name in components))).toEqual([]);
  });

  it('lists every endpoint of the API', () => {
    const endpoints = Object.entries(openapi.paths)
      .flatMap(([path, ops]) => Object.keys(ops).map((method) => `${method.toUpperCase()} ${path}`))
      .filter((endpoint) => endpoint.includes('/v1/'));
    expect(endpoints.sort()).toEqual([...implemented].sort());
  });

  describe.each(Object.entries(mapped))('%s', (name, zodSchema) => {
    const spec = components[name];
    const shape = zodSchema.shape as Record<string, z.ZodType>;

    it('has the same fields', () => {
      expect(Object.keys(shape).sort()).toEqual(Object.keys(spec.properties ?? {}).sort());
    });

    it.each(Object.entries(spec.properties ?? {}))('%s: optional, nullable and enum values match', (field, prop) => {
      const zodField = shape[field];
      if (!zodField) return; // reported by "has the same fields"
      const required = spec.required?.includes(field) ?? false;
      expect(zodField.safeParse(undefined).success, 'accepts a missing value').toBe(!required);
      expect(zodField.safeParse(null).success, 'accepts null').toBe(isNullable(prop));
      const values = allowedValues(prop);
      if (values) {
        for (const value of values) expect(zodField.safeParse(value).success, `accepts ${String(value)}`).toBe(true);
        expect(zodField.safeParse('__not_a_known_value__').success, 'rejects an unknown value').toBe(false);
      }
    });
  });
});
