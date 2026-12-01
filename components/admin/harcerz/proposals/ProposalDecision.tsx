'use client';
// Akceptuj / Odrzuć on a pending proposal. The buttons name the resulting account status; the ones that take the
// account out of the agent's list (→ removed, → rejected) ask for a confirmation first.
import { toast } from '@payloadcms/ui';
import { useState } from 'react';
import { decideProposal } from '@/lib/harcerz/actions';
import { accountStatusLabel, outcomeLabel } from '@/lib/harcerz/labels';
import type { Outcome } from '@/lib/harcerz/types';
import { isDestructiveOutcome } from '../logic';
import { useAction } from '../useAction';

type Props = { proposalId: number; outcome: Outcome };

export function ProposalDecision({ proposalId, outcome }: Props) {
  const { run, isPending } = useAction();
  const [confirming, setConfirming] = useState<boolean | null>(null); // the decision awaiting confirmation

  const decide = (accept: boolean) =>
    run(() => decideProposal(proposalId, accept), {
      onSuccess: ({ accountStatus }) =>
        toast.success(`${accept ? 'Zaakceptowano propozycję' : 'Odrzucono propozycję'}. Źródło: ${accountStatusLabel(accountStatus)}.`),
    });

  const click = (accept: boolean) => {
    if (isDestructiveOutcome(accept ? outcome.accept : outcome.dismiss)) setConfirming(accept);
    else decide(accept);
  };

  const label = (accept: boolean) => {
    const status = accept ? outcome.accept : outcome.dismiss;
    return `${accept ? 'Akceptuj' : 'Odrzuć'} ${status ? outcomeLabel(status) : '(bez zmian)'}`;
  };

  if (confirming !== null) {
    const status = confirming ? outcome.accept : outcome.dismiss;
    return (
      <div className="harcerz-confirm" role="group" aria-label="Potwierdzenie">
        <span>
          {confirming ? 'Zaakceptować' : 'Odrzucić'} propozycję? Źródło będzie: <strong>{status ? accountStatusLabel(status) : 'bez zmian'}</strong>.
        </span>
        <button
          type="button"
          className="harcerz-button harcerz-button--danger"
          disabled={isPending}
          onClick={() => {
            const accept = confirming;
            setConfirming(null);
            decide(accept);
          }}
        >
          Tak
        </button>
        <button type="button" className="harcerz-button" onClick={() => setConfirming(null)}>
          Nie
        </button>
      </div>
    );
  }

  return (
    <div className={`harcerz-decision${isPending ? ' harcerz-decision--pending' : ''}`} aria-busy={isPending}>
      <button type="button" className="harcerz-button harcerz-button--primary" disabled={isPending} onClick={() => click(true)}>
        {label(true)}
      </button>
      <button type="button" className="harcerz-button" disabled={isPending} onClick={() => click(false)}>
        {label(false)}
      </button>
      {isPending && <span className="harcerz-muted">zapisywanie…</span>}
    </div>
  );
}
