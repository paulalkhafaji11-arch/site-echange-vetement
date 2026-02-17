/**
 * src/routes/index.js
 * Route Registry Pattern - Enregistrement centralisé des routes par domaine
 * Permet une scalabilité facile : ajouter un domaine = 1 ligne ici
 */

const registerRoutes = (app) => {
  // Health check (sans authentification)
  app.get('/health', (req, res) => {
    res.json({ 
      status: 'ok',
      service: 'swap-clothes-api',
      timestamp: new Date().toISOString()
    });
  });

  // Test route
  app.get('/api/test', (req, res) => {
    res.json({ 
      message: 'Backend et MongoDB fonctionnent correctement'
    });
  });

  // API v1 Routes
  // Format: app.use('/api/v1/{domaine}', require('../domains/{domaine}/routes'));

  // ========== DOMAINE AUTH ==========
  app.use('/api/v1/auth', require('../routes/auth'));

  // ========== DOMAINE USERS ==========
  app.use('/api/v1/users', require('../routes/users'));

  // ========== DOMAINE ITEMS ==========
  app.use('/api/v1/items', require('../routes/items'));

  // ========== DOMAINE EXCHANGES ==========
  app.use('/api/v1/exchanges', require('../routes/exchanges'));

  // ========== DOMAINE MESSAGES ==========
  app.use('/api/v1/messages', require('../routes/messages'));

  // ========== DOMAINE REVIEWS ==========
  app.use('/api/v1/reviews', require('../routes/reviews'));

  // ========== DOMAINE UPLOADS ==========
  app.use('/api/v1/uploads', require('../routes/uploads'));

  // ========== DOMAINE SHIPMENTS ==========
  app.use('/api/v1/shipments', require('../routes/shipments'));

  // ========== DOMAINE BADGES ==========
  app.use('/api/v1/badges', require('../routes/badges'));

  // ========== DOMAINE CONVERSATIONS ==========
  app.use('/api/v1/conversations', require('../routes/conversations'));
};

module.exports = registerRoutes;
