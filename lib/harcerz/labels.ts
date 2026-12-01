// Polish labels and pill styles for the harcerz-api enums. Unknown values (the API only grows) fall back to the raw value.
import type { AccountSource, AccountStatus, Platform, ProposalKind, ProposalStatus, ReviewStatus } from './types';

/** Mirrors PillStyle from @payloadcms/ui, kept here so this module stays free of UI imports. */
export type PillTone = 'success' | 'warning' | 'error' | 'light' | 'light-gray' | 'dark';

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  pending: 'Oczekuje',
  selected: 'Wybrany',
  rejected: 'Odrzucony',
};

/** Plural forms for filters ("show the selected ones"). */
export const REVIEW_STATUS_FILTER_LABELS: Record<ReviewStatus, string> = {
  pending: 'Oczekujące',
  selected: 'Wybrane',
  rejected: 'Odrzucone',
};

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  active: 'Aktywne',
  paused: 'Wstrzymane',
  candidate: 'Kandydat',
  screened_out: 'Do odrzucenia',
  rejected: 'Odrzucone',
  removed: 'Usunięte',
};

export const ACCOUNT_SOURCE_LABELS: Record<AccountSource, string> = {
  seed: 'Instalacja',
  manual: 'Dodane ręcznie',
  discovered: 'Odkryte',
};

export const PROPOSAL_KIND_LABELS: Record<ProposalKind, string> = {
  add: 'Dodaj',
  remove: 'Usuń',
};

export const PROPOSAL_STATUS_LABELS: Record<ProposalStatus, string> = {
  pending: 'Oczekuje',
  accepted: 'Zaakceptowana',
  dismissed: 'Odrzucona',
};

/** Proposal reasons; the same codes are used for an account's `at_risk_reason`. */
export const REASON_LABELS: Record<string, string> = {
  discovered: 'Znalezione przez agenta',
  failing: 'Nie daje się odczytać',
  inactive: 'Brak nowych postów',
  no_relevant_posts: 'Brak istotnych postów',
  not_selected: 'Posty nie są wybierane',
};

export const CHECK_STATUS_LABELS: Record<string, string> = {
  ok: 'OK',
  blocked: 'Zablokowane',
  error: 'Błąd',
};

export const PLATFORM_LABELS: Record<Platform, string> = {
  facebook: 'Facebook',
  web: 'Strona / blog',
  research: 'Badania',
};

/** The kind of a website, from a discovery check (`check.site.kind`). Only the first six reach proposals. */
export const SITE_KIND_LABELS: Record<string, string> = {
  blog: 'Blog',
  newsletter: 'Newsletter',
  organisation: 'Organizacja',
  research: 'Ośrodek badawczy',
  public_institution: 'Instytucja publiczna',
  specialised_media: 'Media branżowe',
  general_news: 'Portal ogólnoinformacyjny',
  aggregator: 'Agregator',
  shop: 'Sklep',
  other: 'Inne',
};

/** The link to a digest item, by platform. */
const ITEM_LINK_LABELS: Record<string, string> = {
  facebook: 'Otwórz post',
  web: 'Otwórz artykuł',
  research: 'Otwórz publikację',
};

/** The link to an account itself (its page, site or saved search), by platform. */
const ACCOUNT_LINK_LABELS: Record<string, string> = {
  facebook: 'Otwórz stronę na Facebooku',
  web: 'Otwórz stronę',
  research: 'Otwórz wyszukiwanie',
};

const pick = (labels: Record<string, string>, value: string | null | undefined): string =>
  value == null ? '—' : (Object.hasOwn(labels, value) ? labels[value] : value);

export const reviewStatusLabel = (value: string) => pick(REVIEW_STATUS_LABELS, value);
export const accountStatusLabel = (value: string) => pick(ACCOUNT_STATUS_LABELS, value);
export const accountSourceLabel = (value: string) => pick(ACCOUNT_SOURCE_LABELS, value);
export const proposalKindLabel = (value: string) => pick(PROPOSAL_KIND_LABELS, value);
export const proposalStatusLabel = (value: string) => pick(PROPOSAL_STATUS_LABELS, value);
export const reasonLabel = (value: string | null | undefined) => pick(REASON_LABELS, value);
export const checkStatusLabel = (value: string) => pick(CHECK_STATUS_LABELS, value);
export const platformLabel = (value: string) => pick(PLATFORM_LABELS, value);
export const siteKindLabel = (value: string | null | undefined) => pick(SITE_KIND_LABELS, value);
export const itemLinkLabel = (platform: string) => (Object.hasOwn(ITEM_LINK_LABELS, platform) ? ITEM_LINK_LABELS[platform] : 'Otwórz');
export const accountLinkLabel = (platform: string) =>
  Object.hasOwn(ACCOUNT_LINK_LABELS, platform) ? ACCOUNT_LINK_LABELS[platform] : 'Otwórz';

/** "→ Aktywne" for a proposal outcome; null means the account status doesn't change. */
export const outcomeLabel = (status: AccountStatus | null) => (status ? `→ ${accountStatusLabel(status)}` : 'bez zmian');

const REVIEW_STATUS_TONES: Record<string, PillTone> = { pending: 'light', selected: 'success', rejected: 'error' };
const ACCOUNT_STATUS_TONES: Record<string, PillTone> = {
  active: 'success',
  paused: 'warning',
  candidate: 'light',
  screened_out: 'light-gray',
  rejected: 'light-gray',
  removed: 'light-gray',
};
const PROPOSAL_STATUS_TONES: Record<string, PillTone> = { pending: 'warning', accepted: 'success', dismissed: 'light-gray' };
const CHECK_STATUS_TONES: Record<string, PillTone> = { ok: 'success', blocked: 'warning', error: 'error' };

export const reviewStatusTone = (value: string): PillTone => REVIEW_STATUS_TONES[value] ?? 'light';
export const accountStatusTone = (value: string): PillTone => ACCOUNT_STATUS_TONES[value] ?? 'light';
export const proposalStatusTone = (value: string): PillTone => PROPOSAL_STATUS_TONES[value] ?? 'light';
export const checkStatusTone = (value: string): PillTone => CHECK_STATUS_TONES[value] ?? 'light';

/** Relevance is 0–10; only posts >= HARCERZ_MIN_RELEVANCE (7 by default) reach a digest. */
export const relevanceTone = (relevance: number | null): PillTone =>
  relevance == null ? 'light-gray' : relevance >= 9 ? 'success' : relevance >= 7 ? 'light' : 'light-gray';
