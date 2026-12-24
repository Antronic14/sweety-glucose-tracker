import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function extractOrigin(headerValue) {
  try {
    return new URL(headerValue).origin.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function csrfProtection(req, _res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');

  // If neither Origin nor Referer is present (e.g. non-browser API clients/tests), allow
  if (!originHeader && !refererHeader) {
    return next();
  }

  const requestOrigin = originHeader ? extractOrigin(originHeader) : extractOrigin(refererHeader);

  if (!requestOrigin || !env.ALLOWED_ORIGINS.includes(requestOrigin)) {
    return next(
      new AppError('Cross-origin request rejected.', 403, 'CSRF_ORIGIN_REJECTED')
    );
  }

  return next();
}
