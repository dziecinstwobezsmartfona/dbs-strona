import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '../../../../lib/mongodb';
import Pact from '../../../../lib/models/Pact';
import { NO_SCHOOL_ID } from '../../../../lib/schemas/pact';
import { pactFilter } from '../../../../lib/stats';

// Required for Netlify deployment - ensures this route runs as a Node.js function
export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    await dbConnect();

    // Parse query parameters for drill-down filtering
    const url = new URL(request.url);

    const filter = {
      ...pactFilter(url.searchParams),
      // Exclude "Moje dzieci nie chodzą jeszcze do szkoły" option (schoolId = "0")
      // mongoose.trusted: sanitizeFilter would otherwise turn this operator into a plain value
      schoolId: mongoose.trusted({ $ne: NO_SCHOOL_ID }),
    };

    // Get distinct school IDs and count them with optional filtering
    const distinctSchools = await Pact.distinct('schoolId', filter);
    const numberOfSchools = distinctSchools.length;

    return NextResponse.json({
      numberOfSchools
    });
  } catch (error) {
    console.error('Error getting school count:', error);
    return NextResponse.json(
      { message: 'Błąd podczas pobierania liczby szkół' },
      { status: 500 }
    );
  }
}
