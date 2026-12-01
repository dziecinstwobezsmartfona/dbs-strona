'use client';
// Holds a page's optimistic verdicts and gives them to the item cards, bulk buttons and keyboard.
// The optimistic value lasts while the server action runs; then the page re-rendered by refresh() takes over.
// After a failure there is no refresh, so the cards fall back to what the server last rendered (the rollback).
import { toast } from '@payloadcms/ui';
import { createContext, useCallback, useContext, useMemo, useOptimistic, useTransition, type ReactNode } from 'react';
import { reviewItems, type ActionResult } from '@/lib/harcerz/actions';
import { POSTS, plural } from '@/lib/harcerz/format';
import { ACTION_MESSAGES } from '@/lib/harcerz/messages';
import type { ReviewStatus } from '@/lib/harcerz/types';
import { applyVerdicts, type Overrides } from './state';

type ReviewContextValue = {
  overrides: Overrides;
  review: (ids: number[], status: ReviewStatus) => void;
  isPending: boolean;
};

const ReviewContext = createContext<ReviewContextValue | null>(null);

/** The page's review state, or null where nobody may give verdicts (viewers, read-only lists). */
export function useReview(): ReviewContextValue | null {
  return useContext(ReviewContext);
}

const BULK_DONE: Record<ReviewStatus, string> = { selected: 'Wybrano', rejected: 'Odrzucono', pending: 'Przywrócono do oczekujących' };

export function ReviewProvider({ children }: { children: ReactNode }) {
  const [overrides, addOptimistic] = useOptimistic<Overrides, { ids: number[]; status: ReviewStatus }>({}, applyVerdicts);
  const [isPending, startTransition] = useTransition();

  const review = useCallback(
    (ids: number[], status: ReviewStatus) => {
      if (ids.length === 0) return;
      startTransition(async () => {
        addOptimistic({ ids, status });
        let result: ActionResult<{ updated: number; missing: number }>;
        try {
          result = await reviewItems(ids, status);
        } catch {
          // network failure, or an action id from a previous deployment ("Failed to find Server Action")
          result = { ok: false, kind: 'unavailable', message: ACTION_MESSAGES.transportFailure };
        }
        if (!result.ok) toast.error(result.message);
        else if (result.missing > 0) toast.warning(ACTION_MESSAGES.staleItems);
        else if (ids.length > 1) toast.success(`${BULK_DONE[status]} ${plural(result.updated, POSTS)}.`);
      });
    },
    [addOptimistic],
  );

  const value = useMemo(() => ({ overrides, review, isPending }), [overrides, review, isPending]);
  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
}
