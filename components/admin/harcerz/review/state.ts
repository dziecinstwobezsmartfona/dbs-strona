// Optimistic verdict state of a page: verdicts given in this tab that the server render doesn't show yet.
import type { ReviewStatus } from '@/lib/harcerz/types';

export type Overrides = Readonly<Record<number, ReviewStatus>>;
export type VerdictChange = { ids: number[]; status: ReviewStatus };

/** The useOptimistic reducer: later changes win. */
export function applyVerdicts(overrides: Overrides, change: VerdictChange): Overrides {
  const next: Record<number, ReviewStatus> = { ...overrides };
  for (const id of change.ids) next[id] = change.status;
  return next;
}

export function effectiveStatus(id: number, serverStatus: ReviewStatus, overrides: Overrides): ReviewStatus {
  return overrides[id] ?? serverStatus;
}

/** Ids still pending after the optimistic verdicts, e.g. for "select all pending in this story". */
export function pendingIds(items: { id: number; review_status: ReviewStatus }[], overrides: Overrides): number[] {
  return items.filter((item) => effectiveStatus(item.id, item.review_status, overrides) === 'pending').map((item) => item.id);
}

/** Clicking the verdict an item already has takes it back to pending. */
export function toggleTarget(current: ReviewStatus, clicked: Exclude<ReviewStatus, 'pending'>): ReviewStatus {
  return current === clicked ? 'pending' : clicked;
}
