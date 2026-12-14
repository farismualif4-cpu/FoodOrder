const { ZodError } = require('zod');
const multer = require('multer');
const env = require('../config/env');

function formatZodError(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON request body';
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    code = err.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'FILE_UPLOAD_ERROR';
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded image must not exceed 5MB'
        : err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Request validation failed';
    details = formatZodError(err);
  } else if (err.name === 'PrismaClientKnownRequestError') {
    if (err.code === 'P2002') {
      statusCode = 409;
      code = 'UNIQUE_CONSTRAINT_VIOLATION';
      message = 'A record with this unique value already exists';
    } else if (err.code === 'P2003') {
      statusCode = 409;
      code = 'FOREIGN_KEY_CONSTRAINT';
      message = 'Operation violates a related record constraint';
    } else if (err.code === 'P2025') {
      statusCode = 404;
      code = 'RECORD_NOT_FOUND';
      message = 'Requested record was not found';
    }
  }

  const response = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };

  if (env.NODE_ENV === 'development' && statusCode >= 500 && err.stack) {
    response.error.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = errorHandler;
