'use client';
// "Dodaj konto" on the Konta screen. If the account already exists, offers to open it, or to restore it when it
// is out of the agent's list. Stays on the list afterwards (refresh() shows the new row).
import { toast } from '@payloadcms/ui';
import Link from 'next/link';
import { useState } from 'react';
import { createAccount, updateAccount, type ExistingAccount } from '@/lib/harcerz/actions';
import { accountStatusLabel } from '@/lib/harcerz/labels';
import { canRestore, newAccountInput } from '../logic';
import { useAction } from '../useAction';

type Props = {
  /** Path of the Konta screen; an account's page is `${accountsPath}/${id}`. */
  accountsPath: string;
  /** Open on arrival, e.g. from the "+" on the dashboard widget (?add=1). */
  initialOpen?: boolean;
};

const EMPTY = { url: '', name: '', note: '' };

export function AddAccountForm({ accountsPath, initialOpen = false }: Props) {
  const { run, isPending } = useAction();
  const [open, setOpen] = useState(initialOpen);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [existing, setExisting] = useState<ExistingAccount | null>(null);

  const reset = () => {
    setForm(EMPTY);
    setError(null);
    setExisting(null);
  };

  if (!open) {
    return (
      <button type="button" className="harcerz-button harcerz-button--primary" onClick={() => setOpen(true)}>
        + Dodaj konto
      </button>
    );
  }

  const submit = () => {
    setError(null);
    setExisting(null);
    run(() => createAccount(newAccountInput(form)), {
      onSuccess: () => {
        toast.success('Dodano konto.');
        reset();
      },
      onFailure: (result) => {
        if ('existing' in result) setExisting(result.existing);
        else setError(result.message);
        return true;
      },
    });
  };

  const restore = (account: ExistingAccount) =>
    run(() => updateAccount(account.id, { status: 'active' }), {
      onSuccess: () => {
        toast.success('Przywrócono konto.');
        reset();
      },
      onFailure: (result) => {
        setError(result.message);
        return true;
      },
    });

  return (
    <form
      className="harcerz-form harcerz-card"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <p className="harcerz-card__title">Dodaj konto</p>
      <p className="harcerz-card__meta">Na razie tylko Facebook. Nowe konto jest od razu aktywne: agent przeczyta je przy następnym uruchomieniu.</p>
      <label>
        Adres
        <input
          type="text"
          value={form.url}
          maxLength={500}
          required
          placeholder="facebook.com/nazwa-strony"
          onChange={(e) => setForm({ ...form, url: e.target.value })}
          autoFocus
        />
      </label>
      <label>
        Nazwa <span className="harcerz-muted">(opcjonalnie)</span>
        <input type="text" value={form.name} maxLength={200} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </label>
      <label>
        Notatka <span className="harcerz-muted">(opcjonalnie)</span>
        <textarea rows={2} value={form.note} maxLength={2000} onChange={(e) => setForm({ ...form, note: e.target.value })} />
      </label>

      {error && (
        <p className="harcerz-form__error" role="alert">
          {error}
        </p>
      )}
      {existing && (
        <div className="harcerz-confirm" role="status">
          <span>
            To konto już jest na liście: <strong>{existing.name || existing.url}</strong> ({accountStatusLabel(existing.status)}).
          </span>
          <Link href={`${accountsPath}/${existing.id}`} prefetch={false}>
            Otwórz
          </Link>
          {canRestore(existing.status) && (
            <button type="button" className="harcerz-button harcerz-button--primary" disabled={isPending} onClick={() => restore(existing)}>
              Przywróć
            </button>
          )}
        </div>
      )}

      <div className="harcerz-decision">
        <button type="submit" className="harcerz-button harcerz-button--primary" disabled={isPending}>
          {isPending ? 'Zapisywanie…' : 'Dodaj'}
        </button>
        <button
          type="button"
          className="harcerz-button"
          disabled={isPending}
          onClick={() => {
            reset();
            setOpen(false);
          }}
        >
          Anuluj
        </button>
      </div>
    </form>
  );
}
