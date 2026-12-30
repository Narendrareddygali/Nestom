const crypto = require('crypto');
const { rateLimit } = require('express-rate-limit');

const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');

/**
 * Returns the JWT signing secret. Requires JWT_SECRET in production.
 */
function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim();
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be set (minimum 16 characters) in production.');
  }
  console.warn('[Security] JWT_SECRET missing or too short; using ephemeral development secret.');
  return EPHEMERAL_DEV_SECRET;
}

/**
 * Escapes special RegExp characters in user-supplied search strings.
 */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Recursively strips MongoDB operator keys ($...) and dotted keys from input objects
 * to mitigate NoSQL injection.
 */
function sanitizeValue(val) {
  if (Array.isArray(val)) {
    return val.map(sanitizeValue);
  }
  if (val && typeof val === 'object' && !(val instanceof Date)) {
    const clean = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.startsWith('$') || k.includes('.')) {
        continue;
      }
      clean[k] = sanitizeValue(v);
    }
    return clean;
  }
  return val;
}

function mongoSanitizeMiddleware(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts from this IP. Please wait 15 minutes and try again.',
  },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many requests from this IP. Please slow down and try again shortly.',
  },
});

module.exports = {
  getJwtSecret,
  escapeRegex,
  sanitizeValue,
  mongoSanitizeMiddleware,
  authLimiter,
  apiLimiter,
};
