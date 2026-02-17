/**
 * src/utils/api-response.js
 * Format standardisé pour toutes les réponses API
 * Utilisé pour web et mobile
 */

/**
 * Formater une réponse de succès
 * @param {Object} data - Données à retourner
 * @param {String} message - Message optionnel
 * @param {Object} pagination - Objet pagination si applicable
 */
const success = (data, message = null, pagination = null) => {
  const response = {
    status: 'success',
    data,
    timestamp: new Date().toISOString(),
  };

  if (message) response.message = message;
  if (pagination) response.pagination = pagination;

  return response;
};

/**
 * Formater une réponse d'erreur
 * @param {String} code - Code erreur unique (ex: ITEM_NOT_FOUND)
 * @param {String} message - Message erreur utilisateur
 * @param {Array} errors - Détails erreurs (validation, etc.)
 */
const error = (code, message, errors = null) => {
  const response = {
    status: 'error',
    code,
    message,
    timestamp: new Date().toISOString(),
  };

  if (errors && errors.length > 0) {
    response.errors = errors;
  }

  return response;
};

/**
 * Formater une réponse paginée
 * @param {Array} data - Tableau de résultats
 * @param {Number} page - Numéro de page
 * @param {Number} limit - Résultats par page
 * @param {Number} total - Nombre total de résultats
 */
const paginated = (data, page, limit, total) => {
  const pages = Math.ceil(total / limit);
  return success(data, null, {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 20,
    total,
    pages,
    hasMore: page < pages,
  });
};

/**
 * Codes erreur standardisés API
 */
const ErrorCodes = {
  // Authentification
  UNAUTHORIZED: { code: 'UNAUTHORIZED', status: 401, message: 'Authentification requise' },
  INVALID_CREDENTIALS: { code: 'INVALID_CREDENTIALS', status: 401, message: 'Email ou mot de passe incorrect' },
  TOKEN_EXPIRED: { code: 'TOKEN_EXPIRED', status: 401, message: 'Session expirée' },
  INVALID_TOKEN: { code: 'INVALID_TOKEN', status: 401, message: 'Token invalide' },

  // Autorisation
  FORBIDDEN: { code: 'FORBIDDEN', status: 403, message: 'Accès refusé' },
  INSUFFICIENT_PERMISSIONS: { code: 'INSUFFICIENT_PERMISSIONS', status: 403, message: 'Permissions insuffisantes' },

  // Ressource
  NOT_FOUND: { code: 'NOT_FOUND', status: 404, message: 'Ressource non trouvée' },
  ITEM_NOT_FOUND: { code: 'ITEM_NOT_FOUND', status: 404, message: 'Article non trouvé' },
  USER_NOT_FOUND: { code: 'USER_NOT_FOUND', status: 404, message: 'Utilisateur non trouvé' },
  EXCHANGE_NOT_FOUND: { code: 'EXCHANGE_NOT_FOUND', status: 404, message: 'Échange non trouvé' },

  // Validation
  VALIDATION_ERROR: { code: 'VALIDATION_ERROR', status: 400, message: 'Erreur de validation' },
  INVALID_INPUT: { code: 'INVALID_INPUT', status: 400, message: 'Entrée invalide' },
  DUPLICATE_EMAIL: { code: 'DUPLICATE_EMAIL', status: 400, message: 'Email déjà utilisé' },

  // Métier
  INSUFFICIENT_FUNDS: { code: 'INSUFFICIENT_FUNDS', status: 400, message: 'Balance insuffisante' },
  EXCHANGE_NOT_AVAILABLE: { code: 'EXCHANGE_NOT_AVAILABLE', status: 400, message: 'Échange non disponible' },
  INVALID_EXCHANGE_STATUS: { code: 'INVALID_EXCHANGE_STATUS', status: 400, message: 'Statut d\'échange invalide' },
  ITEM_ALREADY_EXCHANGED: { code: 'ITEM_ALREADY_EXCHANGED', status: 400, message: 'Article déjà échangé' },

  // Serveur
  INTERNAL_ERROR: { code: 'INTERNAL_ERROR', status: 500, message: 'Erreur serveur' },
  DATABASE_ERROR: { code: 'DATABASE_ERROR', status: 500, message: 'Erreur base de données' },
  FILE_UPLOAD_ERROR: { code: 'FILE_UPLOAD_ERROR', status: 500, message: 'Erreur lors du téléchargement' },
};

module.exports = {
  success,
  error,
  paginated,
  ErrorCodes,
};
