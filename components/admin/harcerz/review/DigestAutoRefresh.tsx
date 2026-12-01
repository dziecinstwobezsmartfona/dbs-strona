'use client';
// Keeps an open digest current: a later run the same day adds items to it. Refreshes when the tab comes back into
// view and every few minutes while it is visible. router.refresh() re-renders the server components but keeps client
// state (optimistic verdicts, focus, scroll), and the API client doesn't cache, so the new items come in.
// Inside a ReviewProvider it waits while a verdict is being saved; viewers have no provider and just refresh.
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useReview } from './ReviewProvider';

const INTERVAL_MS = 5 * 60_000;
/** Coming back to the tab refreshes at most this often. */
const MIN_GAP_MS = 60_000;

export function DigestAutoRefresh() {
  const router = useRouter();
  const isPending = useReview()?.isPending ?? false;
  const busy = useRef(isPending);

  useEffect(() => {
    busy.current = isPending;
  }, [isPending]);

  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      if (document.visibilityState !== 'visible' || busy.current || Date.now() - last < MIN_GAP_MS) return;
      last = Date.now();
      router.refresh();
    };
    const timer = window.setInterval(refresh, INTERVAL_MS);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [router]);

  return null;
}
