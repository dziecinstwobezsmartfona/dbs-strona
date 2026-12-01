'use client';
// Manual status changes on the Źródło screen: pause / resume, remove (confirmed), restore.
// While a proposal is pending, its decision sets the status, so the control renders nothing.
import { toast } from '@payloadcms/ui';
import { useState } from 'react';
import { updateAccount } from '@/lib/harcerz/actions';
import { accountStatusLabel } from '@/lib/harcerz/labels';
import type { AccountStatus, ProposalKind } from '@/lib/harcerz/types';
import { statusActions, type StatusAction } from '../logic';
import { useAction } from '../useAction';

type Props = {
  accountId: number;
  status: AccountStatus;
  pendingProposal: { id: number; kind: ProposalKind } | null;
};

export function AccountStatusControl({ accountId, status, pendingProposal }: Props) {
  const { run, isPending } = useAction();
  const [confirming, setConfirming] = useState<StatusAction | null>(null);

  // the page's banner explains it and links to the proposal, whose decision sets the status
  if (pendingProposal) return null;

  const actions = statusActions(status);
  if (actions.length === 0) {
    return <p className="harcerz-muted">O tym koncie zdecyduje propozycja.</p>;
  }

  const apply = (action: StatusAction) =>
    run(() => updateAccount(accountId, { status: action.target }), {
      onSuccess: (result) => toast.success(`Źródło jest teraz: ${accountStatusLabel(result.status)}.`),
    });

  if (confirming) {
    return (
      <div className="harcerz-confirm" role="group" aria-label="Potwierdzenie">
        <span>
          Zmienić status na <strong>{accountStatusLabel(confirming.target)}</strong>? Agent przestanie czytać to źródło.
        </span>
        <button
          type="button"
          className="harcerz-button harcerz-button--danger"
          onClick={() => {
            const action = confirming;
            setConfirming(null);
            apply(action);
          }}
        >
          Tak, {confirming.label.toLowerCase()}
        </button>
        <button type="button" className="harcerz-button" onClick={() => setConfirming(null)}>
          Nie
        </button>
      </div>
    );
  }

  return (
    <div className="harcerz-decision" aria-busy={isPending}>
      {actions.map((action) => (
        <button
          key={action.target}
          type="button"
          className={`harcerz-button${action.confirm ? '' : ' harcerz-button--primary'}`}
          disabled={isPending}
          onClick={() => (action.confirm ? setConfirming(action) : apply(action))}
        >
          {action.label}
        </button>
      ))}
      {isPending && <span className="harcerz-muted">zapisywanie…</span>}
    </div>
  );
}
