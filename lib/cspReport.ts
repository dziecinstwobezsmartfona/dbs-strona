// Parsing and rate-limited logging of CSP violation reports (see app/(app)/api/csp-report/route.ts).
// Only the directive, the blocked origin and the page path are logged: no query strings (they can hold
// an email address), no full URLs, no user agent.

export const MAX_REPORT_BYTES = 10_000;
const DEDUPE_MS = 60 * 60 * 1000;
const MAX_TRACKED = 500;

export type CspViolation = { directive: string; blocked: string; path: string };

const clean = (value: unknown, max = 100): string =>
  typeof value === 'string' ? value.replace(/[^\x20-\x7E]/g, '').slice(0, max) : '';

/** "https://x.y/a.js?q=1" -> "https://x.y"; keywords such as "inline" or "eval" are kept as they are. */
function originOf(value: unknown): string {
  const text = clean(value, 2000);
  if (!text) return 'unknown';
  try {
    const url = new URL(text);
    return url.origin !== 'null' ? url.origin : `${url.protocol}`;
  } catch {
    return clean(text.split(/[?#]/)[0], 40) || 'unknown';
  }
}

function pathOf(value: unknown): string {
  try {
    return clean(new URL(clean(value, 2000)).pathname, 200) || '/';
  } catch {
    return 'unknown';
  }
}

function fromFields(fields: Record<string, unknown>, keys: { directive: string[]; blocked: string; doc: string }): CspViolation | null {
  const directive = keys.directive.map((k) => clean(fields[k], 40).split(' ')[0]).find(Boolean);
  if (!directive || !DIRECTIVE.test(directive)) return null;
  return { directive, blocked: originOf(fields[keys.blocked]), path: pathOf(fields[keys.doc]) };
}

// *-src, *-src-elem, *-src-attr and the few directives without that suffix
const DIRECTIVE = /^([a-z]+-)?(src|src-elem|src-attr)$|^(default-src|base-uri|form-action|frame-ancestors|trusted-types|require-trusted-types-for)$/;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Accepts both formats: `report-uri` ({"csp-report": {...}}) and the Reporting API ([{type, body}]). */
export function parseCspReport(body: unknown): CspViolation[] {
  if (isObject(body) && isObject(body['csp-report'])) {
    const v = fromFields(body['csp-report'], {
      directive: ['effective-directive', 'violated-directive'],
      blocked: 'blocked-uri',
      doc: 'document-uri',
    });
    return v ? [v] : [];
  }
  if (Array.isArray(body)) {
    return body
      .slice(0, 20)
      .filter((r) => isObject(r) && r.type === 'csp-violation' && isObject(r.body))
      .map((r) => fromFields((r as { body: Record<string, unknown> }).body, {
        directive: ['effectiveDirective'],
        blocked: 'blockedURL',
        doc: 'documentURL',
      }))
      .filter((v): v is CspViolation => v !== null);
  }
  return [];
}

/** Remembers what was logged recently, so a page with many visitors logs each violation once an hour. */
export function createDeduper({ ttlMs = DEDUPE_MS, max = MAX_TRACKED, now = () => Date.now() } = {}) {
  const seen = new Map<string, number>();
  return (v: CspViolation): boolean => {
    const key = `${v.directive} ${v.blocked} ${v.path}`;
    const t = now();
    const last = seen.get(key);
    if (last !== undefined && t - last < ttlMs) return false;
    if (last === undefined && seen.size >= max) {
      for (const [k, at] of seen) if (t - at >= ttlMs) seen.delete(k);
      if (seen.size >= max) return false; // table full of fresh entries: drop rather than grow
    }
    seen.set(key, t);
    return true;
  };
}

export const formatViolation = (v: CspViolation) => `CSP report-only: ${v.directive} blocked ${v.blocked} on ${v.path}`;
