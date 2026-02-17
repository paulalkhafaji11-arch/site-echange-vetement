// Exchange Statuses
const EXCHANGE_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  BOTH_SHIPPED: 'both_shipped',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  DISPUTE: 'dispute',
};

// Shipping Statuses
const SHIPPING_STATUS = {
  PENDING: 'pending',
  LABEL_CREATED: 'label_created',
  PICKED_UP: 'picked_up',
  IN_TRANSIT: 'in_transit',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  FAILED: 'failed',
};

// Transaction Statuses
const TRANSACTION_STATUS = {
  PENDING: 'pending',
  BLOCKED: 'blocked',
  REVIEWED: 'reviewed',
  RELEASED: 'released',
  REFUNDED: 'refunded',
  DISPUTED: 'disputed',
};

// Review Ratings
const REVIEW_RATINGS = {
  MIN: 1,
  MAX: 5,
};

// Pagination
const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
};

// File Upload
const FILE_EXTENSIONS = {
  IMAGES: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
  MAX_IMAGES_PER_ITEM: 5,
};

// Error Messages
const ERROR_MESSAGES = {
  UNAUTHORIZED: 'Non autorisé',
  FORBIDDEN: 'Accès refusé',
  NOT_FOUND: 'Non trouvé',
  VALIDATION_ERROR: 'Erreur de validation',
  SERVER_ERROR: 'Erreur serveur interne',
};

// Success Messages
const SUCCESS_MESSAGES = {
  CREATED: 'Créé avec succès',
  UPDATED: 'Mis à jour avec succès',
  DELETED: 'Supprimé avec succès',
  FETCHED: 'Récupéré avec succès',
};

module.exports = {
  EXCHANGE_STATUS,
  SHIPPING_STATUS,
  TRANSACTION_STATUS,
  REVIEW_RATINGS,
  PAGINATION,
  FILE_EXTENSIONS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
};
