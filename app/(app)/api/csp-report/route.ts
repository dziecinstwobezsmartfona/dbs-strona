import { NextRequest } from 'next/server';
import { createDeduper, formatViolation, MAX_REPORT_BYTES, parseCspReport } from '../../../../lib/cspReport';

// Browsers post Content-Security-Policy-Report-Only violations here (lib/securityHeaders.ts).
// Each distinct violation is written to the server log at most once an hour; the response is always 204.
const shouldLog = createDeduper();
const noContent = () => new Response(null, { status: 204 });

export async function POST(request: NextRequest) {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_REPORT_BYTES) return noContent();

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_REPORT_BYTES) return noContent();
    body = JSON.parse(text);
  } catch {
    return noContent();
  }

  for (const violation of parseCspReport(body)) {
    if (shouldLog(violation)) console.warn(formatViolation(violation));
  }
  return noContent();
}
