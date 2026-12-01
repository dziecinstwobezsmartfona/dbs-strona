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
export const POSTS: PluralForms = ['post', 'posty', 'postów'];
export const ACCOUNTS: PluralForms = ['konto', 'konta', 'kont'];
export const PROPOSALS: PluralForms = ['propozycja', 'propozycje', 'propozycji'];
export const CHECKS: PluralForms = ['sprawdzenie', 'sprawdzenia', 'sprawdzeń'];
