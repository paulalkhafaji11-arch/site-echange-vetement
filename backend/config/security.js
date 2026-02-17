/**
 * Security Configuration
 * Centralized security settings for the application
 */

module.exports = {
  // Rate Limiting
  rateLimit: {
    general: {
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || 15) * 60 * 1000,
      max: parseInt(process.env.RATE_LIMIT_MAX || 100),
      message: 'Trop de requêtes depuis cette IP, réessayez plus tard.',
    },
    auth: {
      windowMs: parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS || 15) * 60 * 1000,
      max: parseInt(process.env.LOGIN_RATE_LIMIT_MAX || 5),
      message: 'Trop de tentatives de connexion, réessayez dans 15 minutes.',
    },
    api: {
      windowMs: 60 * 1000, // 1 minute
      max: parseInt(process.env.API_RATE_LIMIT_MAX || 30),
    },
  },

  // CORS
  cors: {
    allowedOrigins: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',')
      : ['http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
    maxAge: 600,
  },

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRE || '1h',
    refreshExpiresIn: '7d',
    issuer: 'vetement-exchange',
    audience: 'vetement-exchange-api',
  },

  // Bcrypt
  bcrypt: {
    saltRounds: parseInt(process.env.BCRYPT_ROUNDS || 10),
  },

  // Account Lockout
  accountLockout: {
    maxLoginAttempts: 5,
    lockDuration: 2 * 60 * 60 * 1000, // 2 hours
  },

  // File Upload
  fileUpload: {
    maxSize: parseInt(process.env.MAX_FILE_SIZE || 5242880), // 5MB
    allowedMimeTypes: [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'image/webp',
    ],
    maxFiles: 5,
  },

  // Request Body Limits
  requestLimits: {
    jsonLimit: '10mb',
    urlencodedLimit: '10mb',
    parameterLimit: 50,
  },

  // Sensitive Fields (never expose in responses)
  sensitiveFields: [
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
  ],

  // Helmet Configuration
  helmet: {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    frameguard: { action: 'deny' },
    noSniff: true,
    xssFilter: true,
  },

  // HPP Whitelist (parameters that can be duplicated)
  hppWhitelist: [
    'page',
    'limit',
    'sort',
    'sortBy',
    'sortOrder',
    'category',
    'condition',
    'size',
    'brand',
    'status',
    'tags',
  ],

  // Validation
  validation: {
    passwordMinLength: 8,
    passwordRequireUppercase: true,
    passwordRequireLowercase: true,
    passwordRequireNumbers: true,
    passwordRequireSpecialChars: true,
  },

  // Security Headers
  securityHeaders: {
    xContentTypeOptions: 'nosniff',
    xFrameOptions: 'DENY',
    xXSSProtection: '1; mode=block',
    strictTransportSecurity: 'max-age=31536000; includeSubDomains; preload',
    referrerPolicy: 'strict-origin-when-cross-origin',
  },

  // Environment-specific settings
  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV === 'development',
  isTest: process.env.NODE_ENV === 'test',
};
