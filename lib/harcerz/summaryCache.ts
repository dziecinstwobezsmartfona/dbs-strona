// The last successful /v1/summary, kept for a minute in this server process. The dashboard widget and the nav
// badge read it on every admin page, so this caps them at one API call a minute. Failures aren't cached.
// Przegląd calls getSummary() directly for exact numbers; verdicts and decisions call invalidateSummary().
import 'server-only';
import { getSummary, type HarcerzResult } from './client';
import type { Summary } from './types';

export const SUMMARY_TTL_MS = 60_000;

let cached: { summary: Summary; at: number } | null = null;

export async function getSummaryCached(): Promise<HarcerzResult<Summary>> {
  if (cached && Date.now() - cached.at < SUMMARY_TTL_MS) return { ok: true, data: cached.summary };
  const result = await getSummary();
  if (result.ok) cached = { summary: result.data, at: Date.now() };
  return result;
}

export function invalidateSummary(): void {
  cached = null;
}
