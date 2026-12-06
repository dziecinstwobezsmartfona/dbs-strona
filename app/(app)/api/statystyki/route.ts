import { NextResponse } from 'next/server';
import { getCachedPactStats, statsQuery } from '../../../../lib/stats';
import { errorSummary } from '../../../../lib/log';

// Required for Netlify deployment - ensures this route runs as a Node.js function
export const runtime = 'nodejs';

/** Pact totals and the drill-down breakdown, for ?voivodship=…&district=…&county=… (all optional). */
export async function GET(request: Request) {
  try {
    return NextResponse.json(await getCachedPactStats(statsQuery(new URL(request.url).searchParams)));
  } catch (error) {
    console.error('Error getting statistics:', errorSummary(error));
    return NextResponse.json({ message: 'Błąd podczas pobierania statystyk' }, { status: 500 });
  }
}
