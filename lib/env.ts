import { z } from 'zod';

// Server-side configuration. Validated once, at server start (see instrumentation.ts), so a missing
// variable stops the deploy instead of surfacing later as an S3, Brevo or Payload error.
// No `server-only` import: the Payload CLI and the scripts load payload.config.ts outside Next.

const required = z.string().min(1, 'is missing');
const mongoUrl = required.regex(/^mongodb(\+srv)?:\/\//, 'must start with mongodb:// or mongodb+srv://');
const url = required.pipe(z.url({ protocol: /^https?$/, error: 'must be an http(s) URL' }));
// an empty value counts as "not set"
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const envSchema = z.object({
  PAYLOAD_SECRET: required,
  DATABASE_URL: mongoUrl,
  MONGODB_URI: mongoUrl,
  BREVO_API_KEY: required,
  AWS_S3_BUCKET_NAME: required,
  AWS_ACCESS_KEY_ID: required,
  AWS_SECRET_ACCESS_KEY: required,
  AWS_DEFAULT_REGION: required,
  // only for S3-compatible storage outside AWS (e.g. a Railway bucket)
  AWS_ENDPOINT_URL: optional(url),
  // base URL of the site, used in the password reset email
  FRONTEND_URL: url,
});

export type Env = z.infer<typeof envSchema>;

/** Parses the given variables; the error names every bad variable but never quotes a value. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => {
      const message = issue.code === 'invalid_type' ? 'is missing' : issue.message;
      return `  - ${issue.path.join('.')} ${message}`;
    });
    throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`);
  }
  return result.data;
}

let cached: Env | undefined;

/** The validated `process.env`, parsed on first use. */
export function getEnv(): Env {
  return (cached ??= parseEnv(process.env));
}
