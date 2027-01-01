class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // Map common PostgreSQL constraint codes to clean client errors
  if (err.code === '23505') {
    statusCode = 409;
    message = 'A record with those unique details already exists';
  } else if (err.code === '23503') {
    statusCode = 400;
    message = 'Referenced bus, route, or schedule record does not exist';
  } else if (err.code === '23514') {
    statusCode = 400;
    message = 'Input violates database validation rules';
  }

  const payload = { error: message };
  if (err.details) {
    payload.details = err.details;
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[API Error]', err);
  }
  res.status(statusCode).json(payload);
}

module.exports = {
  AppError,
  errorHandler,
};
