'use client';
// Holds a page's optimistic verdicts and gives them to the item cards, bulk buttons and keyboard.
// The optimistic value lasts while the server action runs; then the page re-rendered by refresh() takes over.
// After a failure there is no refresh, so the cards fall back to what the server last rendered (the rollback).
import { toast } from '@payloadcms/ui';
import { createContext, useCallback, useContext, useMemo, useOptimistic, type ReactNode } from 'react';
import { reviewItems } from '@/lib/harcerz/actions';
import { PUBLICATIONS, plural } from '@/lib/harcerz/format';
import { ACTION_MESSAGES } from '@/lib/harcerz/messages';
import type { ReviewStatus } from '@/lib/harcerz/types';
import { useAction } from '../useAction';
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
  const { run, isPending } = useAction();

  const review = useCallback(
    (ids: number[], status: ReviewStatus) => {
      if (ids.length === 0) return;
      run(() => reviewItems(ids, status), {
        before: () => addOptimistic({ ids, status }),
        onSuccess: (result) => {
          if (result.missing > 0) toast.warning(ACTION_MESSAGES.itemsMissing);
          else if (ids.length > 1) toast.success(`${BULK_DONE[status]} ${plural(result.updated, PUBLICATIONS)}.`);
        },
      });
    },
    [run, addOptimistic],
  );

  const value = useMemo(() => ({ overrides, review, isPending }), [overrides, review, isPending]);
  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
}
