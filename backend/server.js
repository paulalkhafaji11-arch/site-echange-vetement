// ═════════════════════════════════════════════════════════════
// VETEMENT EXCHANGE API - Server Configuration
// ═════════════════════════════════════════════════════════════

// Load environment variables FIRST
require('dotenv').config();

const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const mongoose = require('mongoose');

// ═════════════════════════════════════════════════════════════
// CONFIGURATION
// ═════════════════════════════════════════════════════════════

const config = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/vetement-exchange',
  APP_NAME: process.env.APP_NAME || 'Vetement Exchange API',
};

// Server state
let server = null;
let isShuttingDown = false;

// ═════════════════════════════════════════════════════════════
// LOGGING UTILITIES
// ═════════════════════════════════════════════════════════════

const logger = {
  section: (title) => {
    console.log('\n' + '═'.repeat(70));
    console.log(`  ${title}`);
    console.log('═'.repeat(70));
  },
  
  info: (message, details = '') => {
    console.log(`ℹ️  ${message}`);
    if (details) console.log(`   ${details}`);
  },
  
  success: (message, details = '') => {
    console.log(`✅ ${message}`);
    if (details) console.log(`   ${details}`);
  },
  
  error: (message, details = '') => {
    console.error(`❌ ${message}`);
    if (details) console.error(`   ${details}`);
  },
  
  warning: (message, details = '') => {
    console.warn(`⚠️  ${message}`);
    if (details) console.warn(`   ${details}`);
  },
};

// ═════════════════════════════════════════════════════════════
// ENVIRONMENT VALIDATION
// ═════════════════════════════════════════════════════════════

const validateEnvironment = () => {
  logger.section('Validating Environment Configuration');
  
  const errors = [];
  const warnings = [];
  
  // Check required variables
  if (!process.env.MONGODB_URI && config.NODE_ENV === 'production') {
    errors.push('MONGODB_URI is required in production');
  }
  
  if (!process.env.JWT_SECRET && config.NODE_ENV === 'production') {
    errors.push('JWT_SECRET is required in production');
  }
  
  // Warnings for development defaults
  if (config.NODE_ENV === 'development') {
    if (!process.env.MONGODB_URI) {
      warnings.push('Using default MONGODB_URI (development only)');
    }
    if (!process.env.JWT_SECRET) {
      warnings.push('Using default JWT_SECRET (development only - change in production)');
    }
  }
  
  // Display results
  logger.info(`Environment: ${config.NODE_ENV.toUpperCase()}`);
  logger.info(`Port: ${config.PORT}`);
  logger.info(`MongoDB: ${config.MONGODB_URI}`);
  
  if (warnings.length > 0) {
    warnings.forEach(w => logger.warning(w));
  }
  
  if (errors.length > 0) {
    errors.forEach(e => logger.error(e));
    process.exit(1);
  }
  
  console.log('');
};

// ═════════════════════════════════════════════════════════════
// DATABASE CONNECTION
// ═════════════════════════════════════════════════════════════

const initializeDatabase = async () => {
  logger.section('Initializing MongoDB Connection');
  
  try {
    logger.info('Connecting to MongoDB...');
    await connectDB();
    logger.success('MongoDB connection established');
    
    // Verify connection state
    if (mongoose.connection.readyState === 1) {
      logger.success('Connection state verified (ready)');
    } else {
      throw new Error(`Unexpected connection state: ${mongoose.connection.readyState}`);
    }
    
    console.log('');
    return true;
  } catch (error) {
    logger.error('MongoDB connection failed', error.message);
    
    // Provide helpful hints
    if (error.code === 'ECONNREFUSED') {
      logger.warning('MongoDB server is not running');
      console.log('\nSolutions:');
      console.log('  • Start MongoDB: mongod');
      console.log('  • Use Docker: docker run -d -p 27017:27017 mongo');
      console.log('  • Use MongoDB Atlas: Update MONGODB_URI in .env');
    } else if (error.code === 'ENOTFOUND') {
      logger.warning('Cannot resolve MongoDB hostname');
      console.log('\nVerify MONGODB_URI in .env file');
    } else if (error.includes('authentication')) {
      logger.warning('Authentication failed');
      console.log('\nVerify credentials in MONGODB_URI');
    }
    
    return false;
  }
};

// ═════════════════════════════════════════════════════════════
// SERVER STARTUP
// ═════════════════════════════════════════════════════════════

const startExpressServer = () => {
  return new Promise((resolve) => {
    logger.section('Starting Express Server');
    
    server = app.listen(config.PORT, () => {
      // Display startup banner
      console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║  🎉  ${config.APP_NAME.padEnd(47)}  🎉  ║
║                                                          ║
║  Status:       ✅ ONLINE                                ║
║  Environment:  ${config.NODE_ENV.toUpperCase().padEnd(40)}║
║  Port:         ${config.PORT.toString().padEnd(40)}║
║                                                          ║
║  API URLs:                                              ║
║    • Public API: http://localhost:${config.PORT}/api/v1${' '.repeat(Math.max(0, 18 - config.PORT.toString().length))}║
║    • Health:     http://localhost:${config.PORT}/health${' '.repeat(Math.max(0, 20 - config.PORT.toString().length))}║
║                                                          ║
║  ✨ Ready to accept requests                            ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
      `);
      
      logger.success('Express server is listening');
      logger.info('API prefix', '/api/v1');
      console.log('');
      
      resolve();
    });
    
    // Handle server errors
    server.on('error', handleServerError);
  });
};

const handleServerError = (error) => {
  if (error.code === 'EADDRINUSE') {
    logger.error(`Port ${config.PORT} is already in use`);
    console.log(`Try running: PORT=${config.PORT + 1} npm run dev\n`);
  } else {
    logger.error('Server error', error.message);
  }
  process.exit(1);
};

// ═════════════════════════════════════════════════════════════
// GRACEFUL SHUTDOWN
// ═════════════════════════════════════════════════════════════

const gracefulShutdown = async (signal) => {
  // Prevent duplicate shutdown attempts
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  
  console.log('\n');
  logger.section(`Shutting Down - ${signal} Received`);
  
  // Set shutdown timeout
  const shutdownTimeout = setTimeout(() => {
    logger.error('Shutdown timeout exceeded. Force exiting...');
    process.exit(1);
  }, 10000);
  
  try {
    // Close HTTP server
    if (server) {
      logger.info('Closing Express server...');
      await new Promise((resolve, reject) => {
        server.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      logger.success('Express server closed');
    }
    
    // Close database connection
    if (mongoose.connection.readyState === 1) {
      logger.info('Closing MongoDB connection...');
      await disconnectDB();
      logger.success('MongoDB connection closed');
    }
    
    // Success
    clearTimeout(shutdownTimeout);
    logger.success('Graceful shutdown completed');
    console.log('');
    process.exit(0);
  } catch (error) {
    clearTimeout(shutdownTimeout);
    logger.error('Error during shutdown', error.message);
    process.exit(1);
  }
};

// ═════════════════════════════════════════════════════════════
// PROCESS ERROR HANDLERS
// ═════════════════════════════════════════════════════════════

process.on('uncaughtException', (error) => {
  console.log('\n');
  logger.error('Uncaught Exception', error.message);
  console.error(error.stack);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason) => {
  console.log('\n');
  logger.error('Unhandled Promise Rejection', String(reason));
  gracefulShutdown('UNHANDLED_REJECTION');
});

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ═════════════════════════════════════════════════════════════
// APPLICATION BOOTSTRAP
// ═════════════════════════════════════════════════════════════

const bootstrap = async () => {
  try {
    // Step 1: Validate environment
    validateEnvironment();
    
    // Step 2: Connect to database
    const dbConnected = await initializeDatabase();
    if (!dbConnected) {
      process.exit(1);
    }
    
    // Step 3: Start Express server
    await startExpressServer();
    
    // Step 4: Log success
    logger.section('Server Ready');
    logger.success('Application started successfully');
    logger.info('Waiting for requests...\n');
  } catch (error) {
    logger.error('Bootstrap failed', error.message);
    console.error(error);
    process.exit(1);
  }
};

// ═════════════════════════════════════════════════════════════
// ═════════════════════════════════════════════════════════════
// START APPLICATION
// ═════════════════════════════════════════════════════════════

bootstrap();
