import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/**
 * Centralized Express error handler that maps custom AppErrors and Zod errors
 * to clean JSON responses.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
  }

  if (err?.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid data format.',
        details: err.errors,
      },
    });
  }

  logger.error('Unhandled backend error', err);
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: err?.message || 'An unexpected server error occurred.',
    },
  });
}
