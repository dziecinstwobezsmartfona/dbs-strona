// Polish messages for harcerz-api problems, shared by the view banners and the server actions.
import type { HarcerzErrorKind } from './client';

export const PROBLEM_MESSAGES: Record<HarcerzErrorKind, string> = {
  not_configured: 'Harcerz nie jest skonfigurowany: brakuje HARCERZ_API_URL lub HARCERZ_API_TOKEN.',
  unauthorized: 'Harcerz API odrzuca token (HARCERZ_API_TOKEN).',
  read_only: 'Token Harcerz API jest tylko do odczytu, więc zmiany nie są zapisywane.',
  not_found: 'Nie znaleziono.',
  conflict: 'Stan zmienił się w międzyczasie. Odśwież stronę.',
  invalid: 'Harcerz API zwróciło nieoczekiwane dane. Szczegóły są w logach serwera.',
  unavailable: 'Harcerz API jest niedostępne. Spróbuj ponownie za chwilę.',
};

export const ACTION_MESSAGES = {
  forbidden: 'Nie masz uprawnień do tej zmiany.',
  invalidInput: 'Nieprawidłowe dane.',
  transportFailure: 'Nie udało się zapisać. Odśwież stronę i spróbuj ponownie.',
  itemNotFound: 'Nie ma takiej publikacji.',
  itemsMissing: 'Części publikacji nie ma, więc zostały pominięte.',
  accountRejected: 'Harcerz API odrzuciło ten adres:',
  partiallySaved: 'Część zmian została zapisana przed błędem.',
  proposalDecided: 'Ta propozycja została już rozstrzygnięta. Lista jest odświeżona.',
  proposalNotFound: 'Ta propozycja już nie istnieje. Lista jest odświeżona.',
  accountNotFound: 'To źródło już nie istnieje.',
  accountPendingProposal: 'Status tego źródła zależy od oczekującej propozycji. Najpierw ją rozstrzygnij.',
  accountExists: 'To źródło już jest na liście.',
} as const;
