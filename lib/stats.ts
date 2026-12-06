import { unstable_cache } from 'next/cache';
import mongoose, { type PipelineStage } from 'mongoose';
import dbConnect from './mongodb';
import Pact from './models/Pact';
import { NO_SCHOOL_ID } from './schemas/pact';

/**
 * Drill-down levels of the pact statistics. With the first n parameters given (in this order),
 * the breakdown groups by level n: no parameters → voivodships, voivodship → districts,
 * voivodship + district → counties, all three → schools.
 */
const LEVELS = [
  { param: 'voivodship', field: 'schoolVoivodship' },
  { param: 'district', field: 'schoolDistrict' },
  { param: 'county', field: 'schoolCounty' },
  { param: null, field: 'schoolName' },
] as const;

type Param = NonNullable<(typeof LEVELS)[number]['param']>;
type Field = (typeof LEVELS)[number]['field'];

export type StatsQuery = Partial<Record<Param, string>>;
export type PactFilter = Partial<Record<Exclude<Field, 'schoolName'>, string>>;

export type BreakdownRow = Record<Field, string | null> & { numberOfChildren: number };

export type PactStats = {
  /** Distinct email addresses. */
  numberOfParents: number;
  /** One pact is signed per child, so this is also the number of pacts. */
  numberOfChildren: number;
  /** Distinct schools, without "my children don't go to school yet". */
  numberOfSchools: number;
  breakdown: BreakdownRow[];
};

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

/** The drill-down parameters with a non-empty value. A repeated parameter counts with its first value. */
export function statsQuery(source: ParamSource): StatsQuery {
  const params = source instanceof URLSearchParams ? source : new URLSearchParams();
  if (!(source instanceof URLSearchParams)) {
    for (const [key, value] of Object.entries(source)) {
      for (const v of [value ?? []].flat()) params.append(key, v);
    }
  }
  const query: StatsQuery = {};
  for (const { param } of LEVELS) {
    const value = param && params.get(param);
    if (param && value) query[param] = value;
  }
  return query;
}

/** The Pact filter for a query: every given parameter filters, whatever the drill-down level. */
export function pactFilter(query: StatsQuery | URLSearchParams): PactFilter {
  const q = query instanceof URLSearchParams ? statsQuery(query) : query;
  const filter: PactFilter = {};
  for (const { param, field } of LEVELS) {
    if (param && q[param]) filter[field as keyof PactFilter] = q[param];
  }
  return filter;
}

/** How many leading parameters are given: the level the breakdown groups by. */
export function drillDownLevel(query: StatsQuery): number {
  let level = 0;
  while (level < 3 && query[LEVELS[level].param as Param]) level++;
  return level;
}

/** The $group/$project pair for the breakdown: levels above come from the query, the grouped one from _id. */
function breakdownStages(query: StatsQuery): PipelineStage[] {
  const level = drillDownLevel(query);
  const project: Record<string, unknown> = { _id: 0, numberOfChildren: 1 };
  LEVELS.forEach(({ param, field }, i) => {
    project[field] = i < level ? query[param as Param] : i === level ? '$_id' : null;
  });
  return [
    { $group: { _id: `$${LEVELS[level].field}`, numberOfChildren: { $sum: '$numberOfChildren' } } },
    // _id as tie-breaker, so rows with the same count keep their order between requests
    { $sort: { numberOfChildren: -1, _id: 1 } },
    { $project: project },
  ];
}

/** Totals and breakdown for one drill-down position, straight from the database. */
export async function getPactStats(query: StatsQuery): Promise<PactStats> {
  await dbConnect();
  const filter = pactFilter(query);
  const match: PipelineStage[] = Object.keys(filter).length ? [{ $match: filter }] : [];

  const [totals, schools, breakdown] = await Promise.all([
    Pact.aggregate<{ numberOfParents: number; numberOfChildren: number }>([
      ...match,
      { $group: { _id: '$email', numberOfChildren: { $sum: '$numberOfChildren' } } },
      { $group: { _id: null, numberOfParents: { $sum: 1 }, numberOfChildren: { $sum: '$numberOfChildren' } } },
    ]),
    // mongoose.trusted: sanitizeFilter would otherwise turn this operator into a plain value
    Pact.distinct('schoolId', { ...filter, schoolId: mongoose.trusted({ $ne: NO_SCHOOL_ID }) }),
    Pact.aggregate<BreakdownRow>([...match, ...breakdownStages(query)]),
  ]);

  return {
    numberOfParents: totals[0]?.numberOfParents ?? 0,
    numberOfChildren: totals[0]?.numberOfChildren ?? 0,
    numberOfSchools: schools.length,
    breakdown,
  };
}

export const PACT_STATS_TAG = 'pact-stats';

/**
 * getPactStats cached per query for 60 s; the query (from statsQuery, parameters in a fixed order) is the cache key.
 * A new pact refreshes it at once (revalidateTag(PACT_STATS_TAG) in the pakty route).
 */
export const getCachedPactStats = unstable_cache((query: StatsQuery) => getPactStats(query), ['pact-stats-v1'], {
  revalidate: 60,
  tags: [PACT_STATS_TAG],
});
