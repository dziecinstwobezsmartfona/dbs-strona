import { describe, expect, it } from 'vitest';
import { isTyping, moveFocus, shortcut } from './keys';
import { applyVerdicts, effectiveStatus, pendingIds, toggleTarget } from './state';

describe('optimistic verdicts', () => {
  it('applies changes in order, later ones winning, without mutating', () => {
    const start = { 1: 'selected' as const };
    const next = applyVerdicts(applyVerdicts(start, { ids: [1, 2], status: 'rejected' }), { ids: [2], status: 'pending' });
    expect(next).toEqual({ 1: 'rejected', 2: 'pending' });
    expect(start).toEqual({ 1: 'selected' });
  });

  it('falls back to the server status', () => {
    expect(effectiveStatus(3, 'selected', { 1: 'rejected' })).toBe('selected');
    expect(effectiveStatus(1, 'selected', { 1: 'rejected' })).toBe('rejected');
  });

  it('lists the items still pending', () => {
    const items = [
      { id: 1, review_status: 'pending' as const },
      { id: 2, review_status: 'pending' as const },
      { id: 3, review_status: 'selected' as const },
    ];
    expect(pendingIds(items, {})).toEqual([1, 2]);
    expect(pendingIds(items, { 1: 'selected', 3: 'pending' })).toEqual([2, 3]);
  });

  it('toggles the active verdict back to pending', () => {
    expect(toggleTarget('pending', 'selected')).toBe('selected');
    expect(toggleTarget('selected', 'selected')).toBe('pending');
    expect(toggleTarget('selected', 'rejected')).toBe('rejected');
    expect(toggleTarget('rejected', 'rejected')).toBe('pending');
  });
});

describe('keyboard shortcuts', () => {
  const ev = (key: string, extra: Partial<Parameters<typeof shortcut>[0]> = {}) => ({
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    target: { tagName: 'BODY' } as unknown as EventTarget,
    ...extra,
  });

  it('maps j/k/s/r/u, also with caps lock', () => {
    expect(['j', 'k', 's', 'r', 'u', 'S'].map((k) => shortcut(ev(k)))).toEqual(['next', 'previous', 'select', 'reject', 'reset', 'select']);
    expect(shortcut(ev('x'))).toBeNull();
    expect(shortcut(ev('Enter'))).toBeNull();
  });

  it('ignores modified keys (browser shortcuts like Ctrl+R)', () => {
    expect(shortcut(ev('r', { ctrlKey: true }))).toBeNull();
    expect(shortcut(ev('s', { metaKey: true }))).toBeNull();
    expect(shortcut(ev('j', { altKey: true }))).toBeNull();
  });

  it('stays out of the way while typing or inside menus', () => {
    const t = (o: object) => o as unknown as EventTarget;
    expect(isTyping(t({ tagName: 'INPUT' }))).toBe(true);
    expect(isTyping(t({ tagName: 'textarea' }))).toBe(true);
    expect(isTyping(t({ tagName: 'SELECT' }))).toBe(true);
    expect(isTyping(t({ tagName: 'DIV', isContentEditable: true }))).toBe(true);
    expect(isTyping(t({ tagName: 'BUTTON', closest: () => ({}) }))).toBe(true);
    expect(isTyping(t({ tagName: 'ARTICLE', closest: () => null }))).toBe(false);
    expect(isTyping(null)).toBe(false);
    expect(shortcut(ev('s', { target: t({ tagName: 'INPUT' }) }))).toBeNull();
  });

  it('moves focus with wrapping', () => {
    expect(moveFocus(-1, 1, 3)).toBe(0);
    expect(moveFocus(-1, -1, 3)).toBe(2);
    expect(moveFocus(2, 1, 3)).toBe(0);
    expect(moveFocus(0, -1, 3)).toBe(2);
    expect(moveFocus(1, 1, 3)).toBe(2);
    expect(moveFocus(0, 1, 0)).toBe(-1);
  });
});
