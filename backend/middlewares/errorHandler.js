const AppError = require('../utils/AppError');
const { sendErrorResponse } = require('../utils/response');

/**
 * Global Error Handling Middleware
 * Should be the last middleware in the app
 * Catches all errors from routes and controllers
 */
const errorHandler = (err, req, res, next) => {
  // Default error values
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Erreur serveur interne';
  let errorCode = err.errorCode || 'INTERNAL_ERROR';

  // Log error for debugging
  if (process.env.NODE_ENV !== 'test') {
    console.error(`\n❌ Error [${statusCode}]:`, {
      code: errorCode,
      message: message,
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      timestamp: new Date().toISOString(),
    });
  }

  // Mongoose Validation Error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Erreur de validation';
    errorCode = 'VALIDATION_ERROR';
    const errors = Object.values(err.errors).map((error) => ({
      field: error.path,
      message: error.message,
    }));

    if (process.env.NODE_ENV !== 'test') {
      console.error(`   Fields with errors: ${Object.keys(err.errors).join(', ')}\n`);
    }

    return res.status(statusCode).json({
      success: false,
      statusCode,
      message,
      errorCode,
      errors,
      timestamp: new Date().toISOString(),
    });
  }

  // Mongoose Duplicate Key Error
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    message = `${field} existe déjà: ${value}`;
    errorCode = 'DUPLICATE_ENTRY';

    if (process.env.NODE_ENV !== 'test') {
      console.error(`   Duplicate field: ${field} = ${value}\n`);
    }

    return res.status(statusCode).json({
      success: false,
      statusCode,
      message,
      errorCode,
      field,
      timestamp: new Date().toISOString(),
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Token invalid';
    errorCode = 'INVALID_TOKEN';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expiré';
    errorCode = 'EXPIRED_TOKEN';
  }

  // Cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'ID invalide';
    errorCode = 'INVALID_ID';
  }

  // Log detailed error in development
  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    console.error('   Stack Trace:');
    console.error('   ' + (err.stack || 'No stack trace available').split('\n').join('\n   '));
    console.error('');
  }

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errorCode,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    timestamp: new Date().toISOString(),
  });
};

/**
 * 404 Not Found Middleware
 * Catches requests to routes that don't exist
 */
const notFoundHandler = (req, res) => {
  const message = `Route non trouvée: ${req.originalUrl}`;
  
  if (process.env.NODE_ENV !== 'test') {
    console.error(`\n⚠️  404 Error:`);
    console.error(`   ${req.method} ${req.originalUrl}`);
    console.error(`   IP: ${req.ip}\n`);
  }

  res.status(404).json({
    success: false,
    statusCode: 404,
    errorCode: 'NOT_FOUND',
    message,
    hint: `Available routes are under /api/v1 - See documentation for available endpoints`,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Async handler wrapper for route handlers
 * Catches async errors and passes them to error handler
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
};
