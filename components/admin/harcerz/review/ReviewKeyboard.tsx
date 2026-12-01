'use client';
// Keyboard reviewing: j/k move between items, s selects, r rejects, u resets to pending.
// Items are the cards rendered by ItemFrame inside a ReviewProvider ([data-item-id], with their effective status).
import { useEffect } from 'react';
import type { ReviewStatus } from '@/lib/harcerz/types';
import { moveFocus, shortcut } from './keys';
import { useReview } from './ReviewProvider';
import { toggleTarget } from './state';

const ITEM = '[data-item-id]';

export function ReviewKeyboard() {
  const ctx = useReview();
  const review = ctx?.review;

  useEffect(() => {
    if (!review) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const action = shortcut(event);
      if (!action) return;
      const items = Array.from(document.querySelectorAll<HTMLElement>(ITEM));
      if (items.length === 0) return;
      const focused = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>(ITEM) ?? null;

      if (action === 'next' || action === 'previous') {
        event.preventDefault();
        const index = moveFocus(focused ? items.indexOf(focused) : -1, action === 'next' ? 1 : -1, items.length);
        items[index]?.focus();
        items[index]?.scrollIntoView({ block: 'nearest' });
        return;
      }

      if (!focused) return; // s/r/u act on the focused item only
      event.preventDefault();
      const id = Number(focused.dataset.itemId);
      const current = (focused.dataset.status ?? 'pending') as ReviewStatus;
      const target = action === 'reset' ? 'pending' : toggleTarget(current, action === 'select' ? 'selected' : 'rejected');
      if (target !== current) review([id], target);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [review]);

  if (!review) return null;
  return (
    <p className="harcerz-shortcuts harcerz-muted">
      Skróty: <kbd>j</kbd> / <kbd>k</kbd> następny / poprzedni · <kbd>s</kbd> wybierz · <kbd>r</kbd> odrzuć · <kbd>u</kbd> cofnij
    </p>
  );
}
