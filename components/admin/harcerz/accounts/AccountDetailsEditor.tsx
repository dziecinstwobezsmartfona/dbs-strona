'use client';
// Edit an account's name and note on the Źródło screen. Only changed fields are sent; an emptied field clears it.
import { toast } from '@payloadcms/ui';
import { useState } from 'react';
import { updateAccount } from '@/lib/harcerz/actions';
import { accountEditSchema } from '@/lib/harcerz/types';
import { changedFields } from '../logic';
import { useAction } from '../useAction';

type Props = { accountId: number; name: string | null; note: string | null };

const NAME_MAX = 200;
const NOTE_MAX = 2000;

export function AccountDetailsEditor({ accountId, name, note }: Props) {
  const { run, isPending } = useAction();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: name ?? '', note: note ?? '' });
  const [error, setError] = useState<string | null>(null);

  const open = () => {
    setForm({ name: name ?? '', note: note ?? '' });
    setError(null);
    setEditing(true);
  };

  if (!editing) {
    return (
      <button type="button" className="harcerz-button" onClick={open}>
        Edytuj nazwę i notatkę
      </button>
    );
  }

  const save = () => {
    const changes = changedFields({ name, note }, form);
    if (Object.keys(changes).length === 0) {
      setEditing(false);
      return;
    }
    const valid = accountEditSchema.safeParse(changes);
    if (!valid.success) {
      setError(valid.error.issues[0]?.message ?? 'Nieprawidłowe dane.');
      return;
    }
    run(() => updateAccount(accountId, changes), {
      onSuccess: () => {
        toast.success('Zapisano.');
        setEditing(false);
      },
      onFailure: (result) => {
        setError(result.message);
        return true;
      },
    });
  };

  return (
    <form
      className="harcerz-form"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setEditing(false);
      }}
    >
      <label>
        Nazwa <span className="harcerz-muted">({form.name.length}/{NAME_MAX})</span>
        <input
          type="text"
          value={form.name}
          maxLength={NAME_MAX}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          autoFocus
        />
      </label>
      <label>
        Notatka <span className="harcerz-muted">({form.note.length}/{NOTE_MAX})</span>
        <textarea rows={3} value={form.note} maxLength={NOTE_MAX} onChange={(e) => setForm({ ...form, note: e.target.value })} />
      </label>
      {error && (
        <p className="harcerz-form__error" role="alert">
          {error}
        </p>
      )}
      <div className="harcerz-decision">
        <button type="submit" className="harcerz-button harcerz-button--primary" disabled={isPending}>
          {isPending ? 'Zapisywanie…' : 'Zapisz'}
        </button>
        <button type="button" className="harcerz-button" onClick={() => setEditing(false)} disabled={isPending}>
          Anuluj
        </button>
      </div>
    </form>
  );
}
