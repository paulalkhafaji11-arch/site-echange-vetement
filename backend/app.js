const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const compression = require('compression');
const hpp = require('hpp');

const { connectDB } = require('./config/db');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');
const { sanitizeResponse, validateContentType, sanitizeRequestLog } = require('./middlewares/security');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const itemRoutes = require('./routes/items');
const exchangeRoutes = require('./routes/exchanges');
const messageRoutes = require('./routes/messages');
const transactionRoutes = require('./routes/transactions');
const reviewRoutes = require('./routes/reviews');
const swapRequestRoutes = require('./routes/swapRequests');

const app = express();

// Log setup start
if (process.env.NODE_ENV !== 'test') {
  console.log('📋 Initializing Express application...');
}

/**
 * Middleware Setup
 */

// Trust proxy
app.set('trust proxy', 1);
if (process.env.NODE_ENV !== 'test') console.log('✓ Trust proxy configured');

// Disable X-Powered-By header
app.disable('x-powered-by');

// Security Headers - Helmet (Enhanced)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  ieNoOpen: true,
  noSniff: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xssFilter: true,
}));
if (process.env.NODE_ENV !== 'test') console.log('✓ Helmet security headers enabled (enhanced)');

// Rate Limiting - General
const generalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || 15) * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX || 100), // 100 requests per window
  message: 'Trop de requêtes depuis cette IP, réessayez plus tard.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', generalLimiter);
if (process.env.NODE_ENV !== 'test') console.log('✓ Rate limiting enabled (100 req/15min)');

// Rate Limiting - Auth Routes (stricter)
const authLimiter = rateLimit({
  windowMs: parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS || 15) * 60 * 1000, // 15 minutes
  max: parseInt(process.env.LOGIN_RATE_LIMIT_MAX || 5), // 5 requests per window
  message: 'Trop de tentatives de connexion, réessayez dans 15 minutes.',
  skipSuccessfulRequests: true, // Don't count successful requests
});
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/signup', authLimiter);
if (process.env.NODE_ENV !== 'test') console.log('✓ Auth rate limiting enabled (5 req/15min)');

// Data Sanitization against NoSQL query injection
app.use(mongoSanitize());
if (process.env.NODE_ENV !== 'test') console.log('✓ NoSQL injection protection enabled');

// Data Sanitization against XSS
app.use(xss());
if (process.env.NODE_ENV !== 'test') console.log('✓ XSS protection enabled');

// Prevent HTTP Parameter Pollution
app.use(hpp({
  whitelist: ['page', 'limit', 'sort', 'category', 'condition', 'size', 'brand', 'status'],
}));
if (process.env.NODE_ENV !== 'test') console.log('✓ HTTP parameter pollution protection enabled');

// Compression
app.use(compression());
if (process.env.NODE_ENV !== 'test') console.log('✓ Response compression enabled');

// CORS (Enhanced Configuration)
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',')
      : ['http://localhost:3000'];
    
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Non autorisé par CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
  maxAge: 600, // 10 minutes
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));
if (process.env.NODE_ENV !== 'test') console.log(`✓ CORS enabled (enhanced) for: ${process.env.CORS_ORIGIN || 'http://localhost:3000'}`);;

// Body parser with size limits (prevent DOS)
app.use(express.json({ 
  limit: '10mb',
  type: 'application/json',
}));
app.use(express.urlencoded({ 
  limit: '10mb', 
  extended: true,
  parameterLimit: 50, // Limit number of parameters
}));
if (process.env.NODE_ENV !== 'test') console.log('✓ Body parser configured (with size limits)');

// Content Type Validation
app.use(validateContentType);
if (process.env.NODE_ENV !== 'test') console.log('✓ Content-Type validation enabled');

// Request Logging Sanitization
app.use(sanitizeRequestLog);
if (process.env.NODE_ENV !== 'test') console.log('✓ Request log sanitization enabled');

// Response Sanitization (remove sensitive data)
app.use(sanitizeResponse);
if (process.env.NODE_ENV !== 'test') console.log('✓ Response sanitization enabled');

// HTTP Request Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
  console.log('✓ Morgan HTTP logger enabled');
}

/**
 * Health Check Endpoint
 */
app.get('/health', (req, res) => {
  const healthStatus = {
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    uptime: process.uptime(),
    memory: {
      heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
      heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB',
    },
  };
  res.status(200).json(healthStatus);
});
if (process.env.NODE_ENV !== 'test') console.log('✓ Health check endpoint configured');

/**
 * API Routes v1 Configuration
 */
const apiV1 = express.Router();

// Route registration with logging
const routes = [
  { path: '/auth', router: authRoutes, name: 'Auth' },
  { path: '/users', router: userRoutes, name: 'Users' },
  { path: '/items', router: itemRoutes, name: 'Items' },
  { path: '/exchanges', router: exchangeRoutes, name: 'Exchanges' },
  { path: '/messages', router: messageRoutes, name: 'Messages' },
  { path: '/transactions', router: transactionRoutes, name: 'Transactions' },
  { path: '/reviews', router: reviewRoutes, name: 'Reviews' },
  { path: '/swap-requests', router: swapRequestRoutes, name: 'Swap Requests' },
];

routes.forEach(({ path, router, name }) => {
  apiV1.use(path, router);
  if (process.env.NODE_ENV !== 'test') {
    console.log(`  ✓ Route /api/v1${path.padEnd(15)} → ${name} controller`);
  }
});

// Mount API v1
app.use('/api/v1', apiV1);
if (process.env.NODE_ENV !== 'test') console.log(`✓ All ${routes.length} API routes mounted\n`);

/**
 * Error Handling Middleware
 */

// 404 Not Found handler (must be before global error handler)
app.use(notFoundHandler);
if (process.env.NODE_ENV !== 'test') console.log('✓ 404 Not Found handler configured');

// Global error handler (MUST be last middleware)
app.use(errorHandler);
if (process.env.NODE_ENV !== 'test') console.log('✓ Global error handler configured\n');

module.exports = app;
