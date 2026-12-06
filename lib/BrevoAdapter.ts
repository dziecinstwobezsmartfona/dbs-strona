import type { EmailAdapter } from 'payload'
import { sendTransactional, type BrevoRecipient } from './brevo'

interface BrevoAdapterArgs {
  defaultFromAddress: string
  defaultFromName: string
}

type AddressInput = string | { address: string; name?: string }

// Normalize Payload/Nodemailer-style recipients into Brevo's { email, name } shape
const toRecipients = (to?: AddressInput | AddressInput[]): BrevoRecipient[] | undefined => {
  if (!to) return undefined
  const list = Array.isArray(to) ? to : [to]
  return list.map((entry) =>
    typeof entry === 'string' ? { email: entry } : { email: entry.address, name: entry.name },
  )
}

/**
 * Payload's email adapter (password reset and other Payload emails), sending through lib/brevo.ts.
 * A failed send throws BrevoError, whose message has no response body, so Payload's error log stays clean.
 */
export const brevoAdapter = ({ defaultFromAddress, defaultFromName }: BrevoAdapterArgs): EmailAdapter =>
  () => ({
    name: 'brevo-http',
    defaultFromAddress,
    defaultFromName,
    sendEmail: (message) =>
      sendTransactional({
        sender: { email: defaultFromAddress, name: defaultFromName },
        to: toRecipients(message.to as AddressInput | AddressInput[]) ?? [],
        cc: toRecipients(message.cc as AddressInput | AddressInput[]),
        bcc: toRecipients(message.bcc as AddressInput | AddressInput[]),
        subject: message.subject,
        htmlContent: typeof message.html === 'string' ? message.html : undefined,
        textContent: typeof message.text === 'string' ? message.text : undefined,
      }),
  })
