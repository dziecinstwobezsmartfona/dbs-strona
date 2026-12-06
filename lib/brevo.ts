import { getEnv } from './env';
import { brevoErrorCode } from './log';

// The one place that talks to Brevo's transactional email API (HTTPS, port 443: hosts such as Railway block SMTP).
// Used by the pact confirmation (app/(app)/api/pakty) and by Payload's emails (lib/BrevoAdapter.ts).

export const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
export const SENDER_NAME = 'Dzieciństwo Bez Smartfona';
/** Sender of Payload's own emails (password reset). */
export const NOREPLY_ADDRESS = 'noreply@dziecinstwobezsmartfona.pl';
/** Confirmation sent after a pact is signed: a template designed in the Brevo panel. */
export const PACT_CONFIRMATION = { senderAddress: 'pakt@dziecinstwobezsmartfona.pl', templateId: 1 } as const;

export type BrevoRecipient = { email: string; name?: string };

export type TransactionalEmail = {
  sender: BrevoRecipient;
  to: BrevoRecipient[];
  cc?: BrevoRecipient[];
  bcc?: BrevoRecipient[];
  subject?: string;
  htmlContent?: string;
  textContent?: string;
  templateId?: number;
};

/** A rejected request. The message carries only status and Brevo's error code: the body can quote the recipient. */
export class BrevoError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(`Brevo API error ${status}: ${code}`);
    this.name = 'BrevoError';
  }
}

/** Sends one email; resolves to Brevo's answer ({ messageId }), throws BrevoError or the network error. */
export async function sendTransactional(email: TransactionalEmail): Promise<unknown> {
  const { sender, to, cc, bcc, subject, htmlContent, textContent, templateId } = email;
  const res = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': getEnv().BREVO_API_KEY,
      'content-type': 'application/json',
    },
    // fields left out are not sent at all
    body: JSON.stringify({ sender, to, cc, bcc, subject, htmlContent, textContent, templateId }),
  });

  if (!res.ok) throw new BrevoError(res.status, await brevoErrorCode(res));
  return res.json();
}
