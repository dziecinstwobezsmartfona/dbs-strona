// Keyboard shortcuts for reviewing items: j/k move, s selects, r rejects, u resets to pending.

export type Shortcut = 'next' | 'previous' | 'select' | 'reject' | 'reset';

const KEYS: Record<string, Shortcut> = { j: 'next', k: 'previous', s: 'select', r: 'reject', u: 'reset' };

type KeyEventLike = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  target: EventTarget | null;
};

/** Whether the event comes from somewhere the user types (then shortcuts must stay out of the way). */
export function isTyping(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as { tagName?: string; isContentEditable?: boolean; closest?: (s: string) => unknown };
  const tag = el.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (el.isContentEditable) return true;
  // inside a dialog or popup of the admin UI (e.g. the account menu), leave the keys alone
  return Boolean(el.closest?.('[role="dialog"], [role="menu"], [role="listbox"]'));
}

/** The shortcut for a keydown, or null when it isn't one or must be ignored. Shift is allowed (caps lock). */
export function shortcut(event: KeyEventLike): Shortcut | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  if (isTyping(event.target)) return null;
  return KEYS[event.key.toLowerCase()] ?? null;
}

/** The index to focus after moving `step` from `current` in a list of `length` (wraps; -1 = nothing focused). */
export function moveFocus(current: number, step: 1 | -1, length: number): number {
  if (length === 0) return -1;
  if (current < 0) return step === 1 ? 0 : length - 1;
  return (current + step + length) % length;
}
