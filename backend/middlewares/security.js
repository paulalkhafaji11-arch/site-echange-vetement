/**
 * Security Middleware
 * Removes sensitive fields from response data
 */

/**
 * List of sensitive fields that should never be exposed
 */
const SENSITIVE_FIELDS = [
  'password',
  'passwordHash',
  'refreshToken',
  'refreshTokenExpires',
  'passwordResetToken',
  'passwordResetExpires',
  'passwordChangedAt',
  'loginAttempts',
  'lockUntil',
  '__v',
];

/**
 * Recursively remove sensitive fields from objects
 */
const removeSensitiveData = (obj) => {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }

  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map(item => removeSensitiveData(item));
  }

  // Handle objects
  const cleaned = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      // Skip sensitive fields
      if (SENSITIVE_FIELDS.includes(key)) {
        continue;
      }

      // Recursively clean nested objects
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        cleaned[key] = removeSensitiveData(obj[key]);
      } else {
        cleaned[key] = obj[key];
      }
    }
  }

  return cleaned;
};

/**
 * Middleware to sanitize response data
 * Ensures no sensitive information is leaked
 */
const sanitizeResponse = (req, res, next) => {
  const originalJson = res.json.bind(res);

  res.json = function (data) {
    // Clean the data before sending
    const cleanedData = removeSensitiveData(data);
    return originalJson(cleanedData);
  };

  next();
};

/**
 * Middleware to add security headers
 */
const securityHeaders = (req, res, next) => {
  // Prevent information disclosure
  res.removeHeader('X-Powered-By');
  
  // Additional security headers (if not using Helmet)
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  
  next();
};

/**
 * Middleware to prevent information leakage in error messages
 */
const sanitizeError = (err, req, res, next) => {
  // In production, don't expose stack traces or detailed error messages
  if (process.env.NODE_ENV === 'production') {
    // Remove stack trace
    delete err.stack;
    
    // Generic error message for internal errors
    if (err.statusCode >= 500) {
      err.message = 'Une erreur interne est survenue. Veuillez réessayer plus tard.';
    }
  }
  
  next(err);
};

/**
 * Middleware to validate content type
 */
const validateContentType = (req, res, next) => {
  if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
    const contentType = req.headers['content-type'];
    
    // Allow application/json and multipart/form-data
    if (contentType && 
        !contentType.includes('application/json') && 
        !contentType.includes('multipart/form-data')) {
      return res.status(415).json({
        success: false,
        statusCode: 415,
        message: 'Type de contenu non supporté. Utilisez application/json ou multipart/form-data',
        timestamp: new Date().toISOString(),
      });
    }
  }
  next();
};

/**
 * Middleware to prevent sensitive data logging
 */
const sanitizeRequestLog = (req, res, next) => {
  // Create a sanitized copy of the body for logging
  if (req.body) {
    const sanitizedBody = { ...req.body };
    
    // Remove sensitive fields from logs
    SENSITIVE_FIELDS.forEach(field => {
      if (sanitizedBody[field]) {
        sanitizedBody[field] = '[REDACTED]';
      }
    });
    
    req.sanitizedBody = sanitizedBody;
  }
  
  next();
};

module.exports = {
  sanitizeResponse,
  securityHeaders,
  sanitizeError,
  validateContentType,
  sanitizeRequestLog,
  removeSensitiveData,
  SENSITIVE_FIELDS,
};
