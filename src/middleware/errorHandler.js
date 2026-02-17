const AppError = require('../utils/AppError');

module.exports = (err, req, res, next) => {
  // Normalize non-AppError errors
  if (!(err instanceof AppError)) {
    const converted = new AppError(err.message || 'Internal Server Error', err.status || 500, false);
    converted.stack = err.stack;
    err = converted;
  }

  // Log error (replace with structured logger in future)
  if (process.env.NODE_ENV === 'production') {
    console.error(err.message);
  } else {
    console.error(err);
  }

  const statusCode = err.status || 500;
  const payload = { success: false, error: err.isOperational ? err.message : 'Internal Server Error' };

  if (process.env.NODE_ENV !== 'production') {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};
