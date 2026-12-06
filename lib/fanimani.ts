// FaniMani donation widget. Editors set only the organisation's widget ID in the CMS
// (Konfiguracja strony → Darowizny); the host is fixed here, so the page can never load a script from elsewhere.

/** Widget ID of the organisation as of 2026-12 (the Association). Used until an editor sets another one. */
export const DEFAULT_FANIMANI_WIDGET_ID = 'GxCmocpavo4VCruB5iScHU';

const WIDGET_ID = /^[A-Za-z0-9]{1,64}$/;

export const isFanimaniWidgetId = (id: string): boolean => WIDGET_ID.test(id);

/** Script URL for a widget ID, or null when the ID is empty or malformed (then no widget is shown). */
export function fanimaniWidgetUrl(id: string | null | undefined): string | null {
  const trimmed = id?.trim() ?? '';
  return isFanimaniWidgetId(trimmed) ? `https://widget2.fanimani.pl/${trimmed}.js` : null;
}
