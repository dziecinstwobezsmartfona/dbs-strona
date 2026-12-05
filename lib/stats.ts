/** Pact fields the statistics endpoints can filter on, by query parameter. */
const FILTER_FIELDS = {
  voivodship: 'schoolVoivodship',
  district: 'schoolDistrict',
  county: 'schoolCounty',
} as const;

export type PactFilter = Partial<Record<(typeof FILTER_FIELDS)[keyof typeof FILTER_FIELDS], string>>;

/**
 * Builds the Pact filter for the drill-down query parameters
 * (`voivodship`, `district`, `county`). Only parameters with a non-empty
 * value become keys, so no parameters give `{}` (all pacts).
 */
export function pactFilter(params: URLSearchParams): PactFilter {
  const filter: PactFilter = {};
  for (const [param, field] of Object.entries(FILTER_FIELDS)) {
    const value = params.get(param);
    if (value) filter[field] = value;
  }
  return filter;
}
