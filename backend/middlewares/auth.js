const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');
const AppError = require('../utils/AppError');

/**
 * Authentication Middleware
 * Verifies JWT token and attaches user to request
 */
const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: 'Authentification requise. Token manquant.',
        timestamp: new Date().toISOString(),
      });
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: 'Token invalide ou expiré',
        timestamp: new Date().toISOString(),
      });
    }

    // Fetch user with security fields
    const user = await User.findById(decoded.id).select('+passwordChangedAt');
    if (!user) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: 'Utilisateur non trouvé. Le token est invalide.',
        timestamp: new Date().toISOString(),
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        statusCode: 403,
        message: 'Compte désactivé',
        timestamp: new Date().toISOString(),
      });
    }

    // Check if user changed password after token was issued
    if (user.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: 'Mot de passe récemment modifié. Veuillez vous reconnecter.',
        timestamp: new Date().toISOString(),
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(500).json({
      success: false,
      statusCode: 500,
      message: 'Erreur d\'authentification',
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Optional Authentication Middleware
 * Doesn't require authentication but attaches user if token is valid
 */
const optionalAuthMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (token) {
      const decoded = verifyToken(token);
      if (decoded) {
        const user = await User.findById(decoded.id);
        req.user = user;
      }
    }

    next();
  } catch (error) {
    next();
  }
};

/**
 * Authorization Middleware
 * Checks if user owns the resource
 */
const authorizeOwner = (resourceField = 'ownerId') => {
  return (req, res, next) => {
    try {
      const resourceOwnerId = req.params[resourceField] || req.body[resourceField];

      if (!req.user || req.user._id.toString() !== resourceOwnerId) {
        return res.status(403).json({
          success: false,
          statusCode: 403,
          message: 'Accès refusé',
          timestamp: new Date().toISOString(),
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        statusCode: 500,
        message: 'Erreur d\'autorisation',
        timestamp: new Date().toISOString(),
      });
    }
  };
};

module.exports = {
  authMiddleware,
  optionalAuthMiddleware,
  authorizeOwner,
};
