/**
 * src/config/cors.config.js
 * Configuration CORS pour web + mobile
 * Adaptable par environnement
 */

const corsConfig = {
  // Développement
  development: {
    origin: [
      'http://localhost:3000',     // Web frontend
      'http://localhost:3001',     // Web frontend 2
      'http://localhost:8081',     // React Native (Expo)
      'http://localhost:8100',     // Flutter
      'http://localhost:5000',     // Another dev variant
      'http://127.0.0.1:3000',
      'http://127.0.0.1:8081',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Version', 'X-Device-ID'],
    exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
    maxAge: 86400, // 24h
  },

  // Production
  production: {
    origin: [
      'https://swap-clothes.com',
      'https://www.swap-clothes.com',
      'https://app.swap-clothes.com',    // Mobile web app
      'https://mobile.swap-clothes.com', // Future mobile app
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Version', 'X-Device-ID'],
    exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
    maxAge: 86400,
  },

  // Staging
  staging: {
    origin: [
      'https://staging.swap-clothes.com',
      'https://app-staging.swap-clothes.com',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Version', 'X-Device-ID'],
    exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
    maxAge: 86400,
  }
};

// Récupérer la config selon l'environnement
const getConfig = () => {
  const env = process.env.NODE_ENV || 'development';
  return corsConfig[env] || corsConfig.development;
};

module.exports = {
  corsConfig,
  getConfig,
};
