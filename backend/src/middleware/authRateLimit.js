import { ApiError } from '../utils/ApiError.js';

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS_PER_WINDOW = 15;

const ipAttemptTimestamps = new Map();

export const authRateLimit = (req, res, next) => {
  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  const recent = (ipAttemptTimestamps.get(key) || []).filter((ts) => ts > cutoff);

  if (recent.length >= MAX_ATTEMPTS_PER_WINDOW) {
    const oldestInWindow = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldestInWindow + WINDOW_MS - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSeconds));
    next(
      new ApiError(
        429,
        `Too many authentication attempts. Please try again in ${retryAfterSeconds} second(s).`,
      ),
    );
    return;
  }

  recent.push(now);
  ipAttemptTimestamps.set(key, recent);

  // Prune stale keys periodically to prevent unbounded Map growth
  if (ipAttemptTimestamps.size > 1000) {
    for (const [k, timestamps] of ipAttemptTimestamps.entries()) {
      if (!timestamps.some((ts) => ts > cutoff)) {
        ipAttemptTimestamps.delete(k);
      }
    }
  }

  next();
};
