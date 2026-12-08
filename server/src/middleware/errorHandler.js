import { logger } from '../config/logger.js';

export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function errorHandler(error, req, res, _next) {
  if (error instanceof ApiError) {
    return res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {})
      }
    });
  }

  if (error.name === 'ZodError') {
    const details = error.issues.map(issue => ({
      path: issue.path.join('.'),
      message: issue.message
    }));
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: details[0]?.message || 'Invalid request data.',
        details
      }
    });
  }

  if (error.name === 'MulterError') {
    return res.status(400).json({
      error: {
        code: 'UPLOAD_ERROR',
        message:
          error.code === 'LIMIT_FILE_SIZE'
            ? 'Photo must be 5 MB or smaller.'
            : 'Photo upload was not accepted.'
      }
    });
  }

  if (error.message === 'Photo must be JPG, PNG, or WebP.') {
    return res.status(400).json({
      error: { code: 'INVALID_FILE_TYPE', message: error.message }
    });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      error: { code: 'INVALID_ID', message: 'Invalid report ID.' }
    });
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: error.message }
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      error: { code: 'DUPLICATE_KEY', message: 'An account already exists for this email.' }
    });
  }

  (req.log || logger).error({ err: error, requestId: req.id }, 'Unhandled server error');
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong. Please try again.'
    }
  });
}
