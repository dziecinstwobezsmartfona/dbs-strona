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
    expect(newAccountInput({ url: '  facebook.com/x ', name: ' ', note: '', platform: '' })).toEqual({ url: 'facebook.com/x' });
    expect(newAccountInput({ url: 'facebook.com/x', name: ' X ', note: ' n ', platform: '' })).toEqual({
      url: 'facebook.com/x',
      name: 'X',
      note: 'n',
    });
  });

  it('sends the platform only when one is chosen ("automatycznie" leaves it to the API)', () => {
    expect(newAccountInput({ url: 'https://www.afterbabel.com/', name: '', note: '', platform: '' })).not.toHaveProperty('platform');
    expect(newAccountInput({ url: 'https://example.org/', name: '', note: '', platform: 'research' })).toEqual({
      url: 'https://example.org/',
      platform: 'research',
    });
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
