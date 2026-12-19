import { env } from '../config/env.js';

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  const isSyntaxError = err instanceof SyntaxError && err.status === 400 && 'body' in err;
  const statusCode = isSyntaxError ? 400 : err.statusCode || 500;
  const message = isSyntaxError
    ? 'Invalid JSON payload in request body.'
    : err.message || 'Internal server error.';

  if (!env.isProduction && statusCode >= 500) {
    console.error('[Study Buddy API Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(err.details ? { details: err.details } : {}),
    },
  });
};
