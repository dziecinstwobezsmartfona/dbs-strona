'use client';
// The client part of an item card: border and status pill from the effective (optimistic) verdict, plus the
// Wybierz / Odrzuć toggle when a ReviewProvider is above. The card's content is server-rendered `children`.
import { Pill } from '@payloadcms/ui';
import type { ReactNode } from 'react';
import { reviewStatusLabel, reviewStatusTone } from '@/lib/harcerz/labels';
import type { ReviewStatus } from '@/lib/harcerz/types';
import { useReview } from './ReviewProvider';
import { effectiveStatus, toggleTarget } from './state';

type Props = { id: number; status: ReviewStatus; children: ReactNode };

export function ItemFrame({ id, status: serverStatus, children }: Props) {
  const ctx = useReview();
  const status = ctx ? effectiveStatus(id, serverStatus, ctx.overrides) : serverStatus;
  const saving = ctx !== null && status !== serverStatus;

  return (
    <article
      className={`harcerz-item harcerz-item--${status}${saving ? ' harcerz-item--saving' : ''}`}
      id={`item-${id}`}
      // focus stops and data for the keyboard shortcuts, only where verdicts can be given
      tabIndex={ctx ? 0 : undefined}
      data-item-id={ctx ? id : undefined}
      data-status={ctx ? status : undefined}
    >
      {children}
      <div className="harcerz-item__actions">
        <Pill pillStyle={reviewStatusTone(status)} size="small">
          {reviewStatusLabel(status)}
        </Pill>
        {ctx && (
          <div className="harcerz-verdict" role="group" aria-label="Decyzja">
            <button
              type="button"
              className="harcerz-verdict__button harcerz-verdict__button--select"
              aria-pressed={status === 'selected'}
              title={status === 'selected' ? 'Cofnij wybór (s)' : 'Wybierz (s)'}
              onClick={() => ctx.review([id], toggleTarget(status, 'selected'))}
            >
              Wybierz
            </button>
            <button
              type="button"
              className="harcerz-verdict__button harcerz-verdict__button--reject"
              aria-pressed={status === 'rejected'}
              title={status === 'rejected' ? 'Cofnij odrzucenie (r)' : 'Odrzuć (r)'}
              onClick={() => ctx.review([id], toggleTarget(status, 'rejected'))}
            >
              Odrzuć
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
