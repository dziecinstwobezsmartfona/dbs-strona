import RateLimit from './models/RateLimit';
import { errorSummary } from './log';
import { isDuplicateKeyError } from './mongoErrors';

/**
 * Fixed-window counter stored in MongoDB (expired windows are removed by a TTL index).
 * Returns true when the caller has exceeded `limit` requests in the current window.
 * Fails open: if the counter cannot be updated the request is let through.
 */
export async function isRateLimited(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const windowMs = windowSeconds * 1000;
  const windowStart = Math.floor(Date.now() / windowMs);
  const filter = { key: `${key}:${windowStart}` };
  const update = {
    $inc: { count: 1 },
    $setOnInsert: { expiresAt: new Date((windowStart + 1) * windowMs) },
  };

  try {
    for (let attempt = 0; ; attempt++) {
      try {
        const doc = await RateLimit.findOneAndUpdate(filter, update, { upsert: true, returnDocument: 'after' });
        return doc.count > limit;
      } catch (error) {
        // two simultaneous upserts of a new window: the loser retries once and increments
        if (!isDuplicateKeyError(error) || attempt > 0) throw error;
      }
    }
  } catch (error) {
    // the key can contain an email address, and Mongo errors quote it
    console.error('Rate limit check failed, letting the request through:', errorSummary(error));
    return false;
  }
}
