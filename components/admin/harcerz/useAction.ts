'use client';
// Runs a Harcerz server action inside a transition: a pending flag, transport failures caught (network, or an
// action id from a previous deployment), and failures shown as an error toast unless the caller handles them.
import { toast } from '@payloadcms/ui';
import { useCallback, useTransition } from 'react';
import type { ActionFailure } from '@/lib/harcerz/actions';
import { ACTION_MESSAGES } from '@/lib/harcerz/messages';

type Result = { ok: true } | ActionFailure;

type Handlers<R extends Result> = {
  /** Runs first inside the transition, e.g. to set an optimistic value. */
  before?: () => void;
  onSuccess?: (result: Extract<R, { ok: true }>) => void;
  /** Return true when handled; otherwise the message is shown as an error toast. */
  onFailure?: (result: Extract<R, { ok: false }>) => boolean | void;
};

/** Fired on window after a successful change, so other parts of the page (the nav badge) can reload. */
export const HARCERZ_CHANGED_EVENT = 'harcerz:changed';

const TRANSPORT_FAILURE: ActionFailure = { ok: false, kind: 'unavailable', message: ACTION_MESSAGES.transportFailure };

export function useAction() {
  const [isPending, startTransition] = useTransition();

  const run = useCallback(<R extends Result>(call: () => Promise<R>, handlers: Handlers<R> = {}) => {
    startTransition(async () => {
      handlers.before?.();
      let result: R;
      try {
        result = await call();
      } catch {
        result = TRANSPORT_FAILURE as R;
      }
      if (result.ok) {
        window.dispatchEvent(new Event(HARCERZ_CHANGED_EVENT));
        handlers.onSuccess?.(result as Extract<R, { ok: true }>);
      } else if (!handlers.onFailure?.(result as Extract<R, { ok: false }>)) toast.error(result.message);
    });
  }, []);

  return { run, isPending };
}
