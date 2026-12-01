'use client';
// "Dodaj źródło" on the Źródła screen: a Facebook page, a website or a research search. The type is optional (the API
// takes it from the URL). After adding, shows the account as stored, since the API normalizes the URL. If the
// account already exists, offers to open it, or to restore it when it is out of the agent's list. Stays on the list
// afterwards (refresh() shows the new row).
import { toast } from '@payloadcms/ui';
import Link from 'next/link';
import { useState } from 'react';
import { createAccount, updateAccount, type CreatedAccount, type ExistingAccount } from '@/lib/harcerz/actions';
import { displayUrl } from '@/lib/harcerz/format';
import { PLATFORM_LABELS, accountStatusLabel, platformLabel } from '@/lib/harcerz/labels';
import type { Platform } from '@/lib/harcerz/types';
import { canRestore, newAccountInput, type AccountForm } from '../logic';
import { useAction } from '../useAction';

type Props = {
  /** Path of the Źródła screen; an account's page is `${accountsPath}/${id}`. */
  accountsPath: string;
  /** Open on arrival, e.g. from the "+" on the dashboard widget (?add=1). */
  initialOpen?: boolean;
};

const EMPTY: AccountForm = { url: '', name: '', note: '', platform: '' };
const PLATFORM_CHOICES = Object.entries(PLATFORM_LABELS) as [Platform, string][];

export function AddAccountForm({ accountsPath, initialOpen = false }: Props) {
  const { run, isPending } = useAction();
  const [open, setOpen] = useState(initialOpen);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [existing, setExisting] = useState<ExistingAccount | null>(null);
  const [created, setCreated] = useState<CreatedAccount | null>(null);

  const reset = () => {
    setForm(EMPTY);
    setError(null);
    setExisting(null);
    setCreated(null);
  };

  if (!open) {
    return (
      <button type="button" className="harcerz-button harcerz-button--primary" onClick={() => setOpen(true)}>
        + Dodaj źródło
      </button>
    );
  }

  const submit = () => {
    setError(null);
    setExisting(null);
    setCreated(null);
    run(() => createAccount(newAccountInput(form)), {
      onSuccess: (result) => {
        toast.success('Dodano źródło.');
        reset();
        setCreated({ accountId: result.accountId, url: result.url, platform: result.platform });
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
        toast.success('Przywrócono źródło.');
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
      <p className="harcerz-card__title">Dodaj źródło</p>
      <p className="harcerz-card__meta">
        Strona na Facebooku, strona internetowa lub blog albo wyszukiwanie publikacji naukowych. Nowe źródło jest od razu
        aktywne: agent przeczyta je przy następnym uruchomieniu.
      </p>
      <label>
        Adres
        <input
          type="text"
          value={form.url}
          maxLength={500}
          required
          placeholder="https://…"
          aria-describedby="harcerz-add-account-help"
          onChange={(e) => setForm({ ...form, url: e.target.value })}
          autoFocus
        />
      </label>
      <ul className="harcerz-form__help" id="harcerz-add-account-help">
        <li>
          Facebook: adres strony, np. <code>https://www.facebook.com/NazwaStrony</code>
        </li>
        <li>
          Strona lub blog: dowolna podstrona, zapisany zostanie adres całej strony (<code>https://example.org/blog/wpis</code> →{' '}
          <code>https://example.org/</code>)
        </li>
        <li>Badania: wyszukaj na pubmed.ncbi.nlm.nih.gov lub openalex.org i wklej adres z przeglądarki</li>
      </ul>
      <label>
        Typ
        <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value as AccountForm['platform'] })}>
          <option value="">automatycznie (z adresu)</option>
          {PLATFORM_CHOICES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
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
      {created && (
        <div className="harcerz-confirm" role="status">
          <span>
            Dodano: <strong>{platformLabel(created.platform)}</strong> · <span title={created.url}>{displayUrl(created.url, 60).text}</span>
          </span>
          <Link href={`${accountsPath}/${created.accountId}`} prefetch={false}>
            Otwórz
          </Link>
        </div>
      )}
      {existing && (
        <div className="harcerz-confirm" role="status">
          <span>
            To źródło już jest na liście: <strong>{existing.name || displayUrl(existing.url, 60).text}</strong> ({accountStatusLabel(existing.status)}).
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
