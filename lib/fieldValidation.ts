// Validators for editor-entered settings. Plain checks (no Zod): Payload also runs them in the admin
// browser, under the CSP. Each returns true or a Polish message for the editor.

type Validate = (value: string | null | undefined) => true | string;

const blank = (value: string | null | undefined) => !value?.trim();

/** An https:// address or a path on this site ("/kontakt"); never javascript:, http:, or "//host". */
export function isSafeLink(value: string): boolean {
  const v = value.trim();
  if (/^\/(?!\/)\S*$/.test(v)) return true;
  try {
    const url = new URL(v);
    return url.protocol === 'https:' && !/\s/.test(v);
  } catch {
    return false;
  }
}

export const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const required = (check: Validate): Validate => (value) => (blank(value) ? 'To pole jest wymagane.' : check(value));

export const linkField: Validate = (value) =>
  blank(value) || isSafeLink(value!) || 'Podaj adres zaczynający się od https:// albo ścieżkę na stronie zaczynającą się od /.';

export const emailField: Validate = required((value) => isEmail(value!) || 'Podaj poprawny adres e-mail.');

export const textField: Validate = required(() => true);

/** Digits only, of one of the given lengths (KRS 10, NIP 10, REGON 9 or 14). */
export const digitsField = (label: string, ...lengths: number[]): Validate => (value) => {
  if (blank(value)) return true;
  const v = value!.trim();
  return (/^\d+$/.test(v) && lengths.includes(v.length)) || `${label}: same cyfry, długość ${lengths.join(' lub ')}.`;
};
