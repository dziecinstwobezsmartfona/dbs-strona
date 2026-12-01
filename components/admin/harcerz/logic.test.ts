import { describe, expect, it } from 'vitest';
import { ACCOUNT_STATUSES } from '@/lib/harcerz/types';
import { canRestore, changedFields, isDestructiveOutcome, newAccountInput, statusActions } from './logic';

describe('isDestructiveOutcome', () => {
  it('asks for confirmation only when the account leaves the list', () => {
    expect(isDestructiveOutcome('removed')).toBe(true);
    expect(isDestructiveOutcome('rejected')).toBe(true);
    expect(isDestructiveOutcome('active')).toBe(false);
    expect(isDestructiveOutcome(null)).toBe(false);
  });
});

describe('statusActions', () => {
  it('offers pause or resume, and remove with a confirmation', () => {
    expect(statusActions('active')).toEqual([
      { target: 'paused', label: 'Wstrzymaj' },
      { target: 'removed', label: 'Usuń', confirm: true },
    ]);
    expect(statusActions('paused').map((a) => a.target)).toEqual(['active', 'removed']);
  });

  it('offers restoring to active for accounts out of the list', () => {
    for (const status of ['removed', 'rejected', 'screened_out'] as const) {
      expect(statusActions(status)).toEqual([{ target: 'active', label: 'Przywróć' }]);
      expect(canRestore(status)).toBe(true);
    }
  });

  it('leaves candidates to their proposal', () => {
    expect(statusActions('candidate')).toEqual([]);
    expect(canRestore('candidate')).toBe(false);
  });

  it('never offers the current status or a status only proposals may set', () => {
    for (const status of ACCOUNT_STATUSES) {
      for (const action of statusActions(status)) {
        expect(action.target).not.toBe(status);
        expect(['active', 'paused', 'removed']).toContain(action.target);
      }
    }
  });
});

describe('newAccountInput', () => {
  it('trims and leaves out empty optional fields', () => {
    expect(newAccountInput({ url: '  facebook.com/x ', name: ' ', note: '' })).toEqual({ url: 'facebook.com/x' });
    expect(newAccountInput({ url: 'facebook.com/x', name: ' X ', note: ' n ' })).toEqual({ url: 'facebook.com/x', name: 'X', note: 'n' });
  });
});

describe('changedFields', () => {
  it('sends only what changed, and "" for a cleared field', () => {
    const original = { name: 'Stara', note: null };
    expect(changedFields(original, { name: 'Stara', note: '' })).toEqual({});
    expect(changedFields(original, { name: ' Nowa ', note: '' })).toEqual({ name: 'Nowa' });
    expect(changedFields(original, { name: '', note: 'notatka' })).toEqual({ name: '', note: 'notatka' });
  });
});
