const { ZodError } = require('zod');
const AppError = require('../utils/AppError');

const REDACTED_DUPLICATE_FIELDS = new Set(['apiKeyHash', 'passwordHash']);

function notFoundHandler(req, _res, next) {
  next(
    new AppError(
      404,
      'NOT_FOUND',
      `Route not found: ${req.method} ${req.originalUrl}`
    )
  );
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError || err.name === 'ZodError') {
    const details = (err.issues || []).map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details,
      },
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: {
        code: 'INVALID_ID',
        message: `Invalid ${err.path || 'id'}`,
        details: null,
      },
    });
  }

  if (err.code === 11000) {
    const fields = err.keyValue ? Object.keys(err.keyValue) : [];
    const message = fields.length
      ? `Duplicate value for ${fields.join(', ')}`
      : 'Duplicate key error';

    let details = null;
    if (err.keyValue) {
      details = {};
      for (const [key, value] of Object.entries(err.keyValue)) {
        details[key] = REDACTED_DUPLICATE_FIELDS.has(key) ? '[REDACTED]' : value;
      }
    }

    return res.status(409).json({
      error: {
        code: 'DUPLICATE_KEY',
        message,
        details,
      },
    });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code || 'APP_ERROR',
        message: err.message || 'Request failed',
        details: err.details ?? null,
      },
    });
  }

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
      details: null,
    },
  });
}

module.exports = { notFoundHandler, errorHandler };
