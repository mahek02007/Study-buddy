import { ApiError } from '../utils/ApiError.js';

const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 20;

const userRequestTimestamps = new Map();

export const aiRateLimit = (req, res, next) => {
  const key = req.user?.id || req.ip || 'anonymous';
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  const recent = (userRequestTimestamps.get(key) || []).filter((ts) => ts > cutoff);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldestInWindow = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldestInWindow + WINDOW_MS - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSeconds));
    next(
      new ApiError(
        429,
        `Too many AI requests. Please wait ${retryAfterSeconds} second(s) before trying again.`,
      ),
    );
    return;
  }

  recent.push(now);
  userRequestTimestamps.set(key, recent);
  next();
};
