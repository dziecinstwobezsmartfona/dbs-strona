// Display formatting for the Harcerz panel: Polish locale, Warsaw time.
const TIME_ZONE = 'Europe/Warsaw';

const dateFormat = new Intl.DateTimeFormat('pl-PL', { timeZone: TIME_ZONE, day: 'numeric', month: 'long', year: 'numeric' });
// calendar dates carry no time zone: format them in UTC so they never shift by a day
const dayFormat = new Intl.DateTimeFormat('pl-PL', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat('pl-PL', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const timeFormat = new Intl.DateTimeFormat('pl-PL', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' });
// a sortable day key in Warsaw, to tell whether two timestamps fall on the same day
const dayKeyFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
const relativeFormat = new Intl.RelativeTimeFormat('pl-PL', { numeric: 'auto' });

const EMPTY = '—';

/** A calendar date (YYYY-MM-DD, e.g. digest_date) as "30 listopada 2026". It has no time zone, so it isn't shifted. */
export function formatDay(day: string | null | undefined): string {
  if (!day) return EMPTY;
  const [y, m, d] = day.split('-').map(Number);
  if (!y || !m || !d) return day;
  return dayFormat.format(new Date(Date.UTC(y, m - 1, d)));
}

/** An ISO timestamp as a date in Warsaw. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return EMPTY;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateFormat.format(date);
}

/** An ISO timestamp as date and time in Warsaw ("30 lis 2026, 23:00"). */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return EMPTY;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : dateTimeFormat.format(date);
}

// midnight in the timestamp's own terms: UTC or no offset. Checked on the string, because in Warsaw it reads 01:00 or 02:00.
const MIDNIGHT = /^(\d{4}-\d{2}-\d{2})T00:00(?::00(?:\.0+)?)?(?:Z|[+-]00:?00)?$/i;

/**
 * When an item was published. Websites and papers usually give only a date, which arrives as midnight: show just
 * the day then (unshifted). Anything else gets date and time in Warsaw.
 */
export function formatPostedAt(iso: string | null | undefined): string {
  const midnight = iso ? MIDNIGHT.exec(iso) : null;
  return midnight ? formatDay(midnight[1]) : formatDateTime(iso);
}

/** Updates within this many ms of creation are the same run, not a later one. */
const SAME_RUN_MS = 60_000;

/**
 * "Zaktualizowano 14:05" when a later run added to the digest (updated_at after created_at), with the date too when
 * it was another day. Null when the digest hasn't changed since it was created.
 */
export function digestUpdatedLabel(createdAt: string, updatedAt: string): string | null {
  const created = new Date(createdAt);
  const updated = new Date(updatedAt);
  if (Number.isNaN(created.getTime()) || Number.isNaN(updated.getTime())) return null;
  if (updated.getTime() - created.getTime() < SAME_RUN_MS) return null;
  const sameDay = dayKeyFormat.format(created) === dayKeyFormat.format(updated);
  return `Zaktualizowano ${sameDay ? timeFormat.format(updated) : dateTimeFormat.format(updated)}`;
}

const PREPRINT = /\s*\(preprint\)\s*$/i;

/** Research items name the journal as author, with " (preprint)" appended for preprints: split it off. */
export function splitPreprint(author: string | null | undefined): { author: string | null; preprint: boolean } {
  if (!author) return { author: null, preprint: false };
  if (!PREPRINT.test(author)) return { author, preprint: false };
  return { author: author.replace(PREPRINT, '') || null, preprint: true };
}

/**
 * A URL for display: no scheme, no "www.", decoded (research searches are long and URL-encoded, "+" is a space),
 * and cut to `max` characters with an ellipsis. `full` is the whole decoded text, for a tooltip.
 */
export function displayUrl(url: string, max = 60): { text: string; full: string } {
  let full = url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\+/g, ' ');
  try {
    full = decodeURIComponent(full);
  } catch {
    // a stray "%": keep it encoded
  }
  full = full.replace(/\/$/, '');
  return { text: full.length > max ? `${full.slice(0, max - 1)}…` : full, full };
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** "2 dni temu", "wczoraj", "przed chwilą". */
export function formatRelative(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return EMPTY;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relativeFormat.format(Math.round(seconds / size), unit);
  }
  return 'przed chwilą';
}

/** ok_rate (0–1) as "95%". */
export function formatPercent(rate: number | null | undefined): string {
  return rate == null ? EMPTY : `${Math.round(rate * 100)}%`;
}

const pluralRules = new Intl.PluralRules('pl-PL');

/** "1 post", "3 posty", "5 postów": forms are [one, few, many]. */
export function plural(count: number, forms: [string, string, string]): string {
  return `${count} ${pluralWord(count, forms)}`;
}

/** Only the word: "posty" for 3. */
export function pluralWord(count: number, [one, few, many]: [string, string, string]): string {
  const rule = pluralRules.select(count);
  return rule === 'one' ? one : rule === 'few' ? few : many;
}

export type PluralForms = [string, string, string];
/** Digest items of any platform: posts, articles and papers. */
export const PUBLICATIONS: PluralForms = ['publikacja', 'publikacje', 'publikacji'];
export const ACCOUNTS: PluralForms = ['źródło', 'źródła', 'źródeł'];
export const PROPOSALS: PluralForms = ['propozycja', 'propozycje', 'propozycji'];
export const CHECKS: PluralForms = ['sprawdzenie', 'sprawdzenia', 'sprawdzeń'];
