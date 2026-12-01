'use client';
// "Select / reject all pending items of this story". Rejecting is the destructive one, so it asks first.
import { useState } from 'react';
import { PUBLICATIONS, plural } from '@/lib/harcerz/format';
import type { ReviewStatus } from '@/lib/harcerz/types';
import { useReview } from './ReviewProvider';
import { pendingIds } from './state';

type Props = { items: { id: number; review_status: ReviewStatus }[] };

export function StoryBulkActions({ items }: Props) {
  const ctx = useReview();
  const [confirming, setConfirming] = useState(false);
  if (!ctx) return null;
  const ids = pendingIds(items, ctx.overrides);
  if (ids.length === 0) return null;

  if (confirming) {
    return (
      <span className="harcerz-bulk harcerz-bulk--confirm" role="group" aria-label="Potwierdzenie">
        Odrzucić {plural(ids.length, PUBLICATIONS)}?
        <button
          type="button"
          className="harcerz-bulk__button harcerz-bulk__button--danger"
          onClick={() => {
            setConfirming(false);
            ctx.review(ids, 'rejected');
          }}
        >
          Tak, odrzuć
        </button>
        <button type="button" className="harcerz-bulk__button" onClick={() => setConfirming(false)}>
          Nie
        </button>
      </span>
    );
  }

  return (
    <span className="harcerz-bulk">
      <button type="button" className="harcerz-bulk__button" onClick={() => ctx.review(ids, 'selected')}>
        Wybierz oczekujące ({ids.length})
      </button>
      <button type="button" className="harcerz-bulk__button" onClick={() => setConfirming(true)}>
        Odrzuć oczekujące ({ids.length})
      </button>
    </span>
  );
}
