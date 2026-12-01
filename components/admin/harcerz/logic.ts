// Pure rules behind the Step 4 controls (proposal decisions, account status, account forms).
import type { AccountStatus, ManualAccountStatus, Platform } from '@/lib/harcerz/types';

/** Outcomes that take an account out of the agent's list need a confirmation click. */
export function isDestructiveOutcome(status: AccountStatus | null): boolean {
  return status === 'removed' || status === 'rejected';
}

export type StatusAction = { target: ManualAccountStatus; label: string; confirm?: boolean };

/**
 * The manual status changes offered for an account. The API allows active / paused / removed from any status,
 * except while a proposal is pending (the caller shows a link to it instead). Candidates are decided by their
 * 'add' proposal, so they get nothing.
 */
export function statusActions(status: AccountStatus): StatusAction[] {
  switch (status) {
    case 'active':
      return [
        { target: 'paused', label: 'Wstrzymaj' },
        { target: 'removed', label: 'Usuń', confirm: true },
      ];
    case 'paused':
      return [
        { target: 'active', label: 'Wznów' },
        { target: 'removed', label: 'Usuń', confirm: true },
      ];
    case 'candidate':
      return [];
    default:
      return canRestore(status) ? [{ target: 'active', label: 'Przywróć' }] : [];
  }
}

const RESTORABLE: AccountStatus[] = ['removed', 'rejected', 'screened_out'];

/** Accounts out of the agent's list that a person may bring back (to active). */
export const canRestore = (status: AccountStatus) => RESTORABLE.includes(status);

/** '' is "Typ: automatycznie": the API takes the platform from the URL. */
export type AccountForm = { url: string; name: string; note: string; platform: Platform | '' };

/** The add-account form as createAccount input: trimmed, empty optional fields left out, platform only when chosen. */
export function newAccountInput(form: AccountForm): { url: string; name?: string; note?: string; platform?: Platform } {
  const name = form.name.trim();
  const note = form.note.trim();
  return { url: form.url.trim(), ...(name && { name }), ...(note && { note }), ...(form.platform && { platform: form.platform }) };
}

type Details = { name: string | null; note: string | null };

/** Only the fields that changed; a field emptied by the editor is sent as "" (the API clears it). */
export function changedFields(original: Details, edited: { name: string; note: string }): { name?: string; note?: string } {
  const changes: { name?: string; note?: string } = {};
  for (const key of ['name', 'note'] as const) {
    const before = (original[key] ?? '').trim();
    const after = edited[key].trim();
    if (after !== before) changes[key] = after;
  }
  return changes;
}
