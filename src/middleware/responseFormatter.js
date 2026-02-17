/**
 * src/middleware/responseFormatter.js
 * Middleware pour formater automatiquement les réponses
 * Utilisé pour API web + mobile
 */

const { success, paginated } = require('../utils/api-response');

/**
 * Middleware pour formater les réponses de succès
 * Permet aux controllers de simplement faire: res.success(data)
 */
const responseFormatter = (req, res, next) => {
  // Méthode pour réponse de succès simple
  res.success = (data, message = null, statusCode = 200) => {
    return res.status(statusCode).json(success(data, message));
  };

  // Méthode pour réponse paginée
  res.paginated = (data, page, limit, total, statusCode = 200) => {
    return res.status(statusCode).json(paginated(data, page, limit, total));
  };

  // Ajouter timestamp aux réponses
  const originalJson = res.json.bind(res);
  res.json = function(body) {
    if (typeof body === 'object' && !body.timestamp) {
      body.timestamp = new Date().toISOString();
    }
    return originalJson(body);
  };

  next();
};

module.exports = responseFormatter;
