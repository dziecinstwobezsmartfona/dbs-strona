// Turns on reviewing for a part of a page: only for editors and admins. Viewers get the plain read-only cards.
import type { ReactNode } from 'react';
import { ReviewKeyboard } from './ReviewKeyboard';
import { ReviewProvider } from './ReviewProvider';

type Props = {
  canAct: boolean;
  /** Keyboard shortcuts (j/k/s/r/u) for this list. */
  keyboard?: boolean;
  children: ReactNode;
};

export function Reviewable({ canAct, keyboard = false, children }: Props) {
  if (!canAct) return <>{children}</>;
  return (
    <ReviewProvider>
      {keyboard && <ReviewKeyboard />}
      {children}
    </ReviewProvider>
  );
}
