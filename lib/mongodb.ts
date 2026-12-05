import mongoose from 'mongoose';
import { getEnv } from './env';

// Query operators ($gt, $ne, ...) coming from user input are treated as plain values
mongoose.set('sanitizeFilter', true);

/**
 * Connection for the pact features (pacts, newsletter subscribers, rate limits), on MONGODB_URI.
 * Deliberately independent of Payload, which opens its own connection on DATABASE_URL with its own
 * copy of Mongoose, so the two can live in different databases.
 *
 * The connection is cached on globalThis so hot reloads in development don't open a new one each time.
 */
declare global {
  var mongooseCache: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null } | undefined;
}

const cached = (globalThis.mongooseCache ??= { conn: null, promise: null });

async function dbConnect() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(getEnv().MONGODB_URI, opts);
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export default dbConnect;
