// Security headers for every response (wired up in next.config.ts).
// The CSP is Report-Only for now: violations are reported to CSP_REPORT_PATH and logged, nothing is blocked.
// Once the reports show the list below is complete, switch the header name to Content-Security-Policy.

export const CSP_REPORT_PATH = '/api/csp-report';

// Third-party origins the site really uses, per directive
const FANIMANI = {
  script: ['https://widget2.fanimani.pl'], // donation widget on /wspieram
  style: ['https://fonts.googleapis.com'], // the widget adds a Google Fonts stylesheet
  font: ['https://fonts.gstatic.com'],
  img: ['https://static2.fanimani.pl', 'https://staticfiles.fanimani.pl'],
  connect: ['https://fanimani.pl'], // the widget's transactions API
};
const YOUTUBE_FRAMES = ['https://www.youtube.com', 'https://www.youtube-nocookie.com']; // YouTube block in articles
const PAYLOAD_ADMIN_IMG = ['https://www.gravatar.com']; // user avatars in the admin panel

const join = (...sources: string[]) => sources.join(' ');

export function contentSecurityPolicy({ development = false } = {}): string {
  const directives: Record<string, string> = {
    'default-src': "'self'",
    // Next.js inlines its bootstrap scripts; without nonces (which would make every page dynamic) this needs 'unsafe-inline'
    'script-src': join("'self'", "'unsafe-inline'", ...(development ? ["'unsafe-eval'"] : []), ...FANIMANI.script),
    'style-src': join("'self'", "'unsafe-inline'", ...FANIMANI.style),
    'font-src': join("'self'", 'data:', ...FANIMANI.font),
    'img-src': join("'self'", 'data:', 'blob:', ...FANIMANI.img, ...PAYLOAD_ADMIN_IMG),
    'connect-src': join("'self'", ...FANIMANI.connect, ...(development ? ['ws:'] : [])),
    'frame-src': join("'self'", ...YOUTUBE_FRAMES),
    'worker-src': join("'self'", 'blob:'),
    'object-src': "'none'",
    'base-uri': "'self'",
    'form-action': "'self'",
    'frame-ancestors': "'self'",
    'report-uri': CSP_REPORT_PATH,
  };
  return Object.entries(directives).map(([name, value]) => `${name} ${value}`).join('; ');
}

export function securityHeaders({ production = false } = {}): { key: string; value: string }[] {
  return [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    // SAMEORIGIN, not DENY: the Payload admin may frame its own pages
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    // autoplay and encrypted-media are left alone: the YouTube iframes ask for them
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
    { key: 'Content-Security-Policy-Report-Only', value: contentSecurityPolicy({ development: !production }) },
    // HTTPS only in production; no includeSubDomains/preload, so other subdomains are not affected
    ...(production ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }] : []),
  ];
}
