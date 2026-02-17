const { body, validationResult, param, query } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Validation middleware to check results
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((error) => ({
      field: error.param,
      message: error.msg,
    }));

    return res.status(400).json({
      success: false,
      statusCode: 400,
      message: 'Erreur de validation',
      errors: formattedErrors,
      timestamp: new Date().toISOString(),
    });
  }

  next();
};

/**
 * Authentication Validators
 */
const validateSignup = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('Le prénom est requis')
    .isLength({ min: 2 })
    .withMessage('Le prénom doit avoir au moins 2 caractères'),
  body('lastName')
    .trim()
    .notEmpty()
    .withMessage('Le nom est requis')
    .isLength({ min: 2 })
    .withMessage('Le nom doit avoir au moins 2 caractères'),
  body('email')
    .isEmail()
    .withMessage('Email invalide')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Le mot de passe doit avoir au moins 8 caractères')
    .matches(/[A-Z]/)
    .withMessage('Le mot de passe doit contenir au moins une majuscule')
    .matches(/[a-z]/)
    .withMessage('Le mot de passe doit contenir au moins une minuscule')
    .matches(/[0-9]/)
    .withMessage('Le mot de passe doit contenir au moins un chiffre')
    .matches(/[@$!%*?&#]/)
    .withMessage('Le mot de passe doit contenir au moins un caractère spécial (@$!%*?&#)'),
  body('passwordConfirm')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Les mots de passe ne correspondent pas'),

  handleValidationErrors,
];

const validateLogin = [
  body('email')
    .isEmail()
    .withMessage('Email invalide')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Le mot de passe est requis'),

  handleValidationErrors,
];

/**
 * Change Password Validator
 */
const validateChangePassword = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Le mot de passe actuel est requis'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('Le nouveau mot de passe doit avoir au moins 8 caractères')
    .matches(/[A-Z]/)
    .withMessage('Le mot de passe doit contenir au moins une majuscule')
    .matches(/[a-z]/)
    .withMessage('Le mot de passe doit contenir au moins une minuscule')
    .matches(/[0-9]/)
    .withMessage('Le mot de passe doit contenir au moins un chiffre')
    .matches(/[@$!%*?&#]/)
    .withMessage('Le mot de passe doit contenir au moins un caractère spécial (@$!%*?&#)')
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage('Le nouveau mot de passe doit être différent de l\'ancien'),
  body('newPasswordConfirm')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Les mots de passe ne correspondent pas'),

  handleValidationErrors,
];

/**
 * Item Validators
 */
const validateCreateItem = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Le titre est requis')
    .isLength({ min: 5, max: 100 })
    .withMessage('Le titre doit avoir entre 5 et 100 caractères'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('La description est requise')
    .isLength({ min: 20, max: 2000 })
    .withMessage('La description doit avoir entre 20 et 2000 caractères'),
  body('brand')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('La marque ne peut pas dépasser 50 caractères'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Le prix doit être un nombre positif'),
  body('category')
    .isIn(['tops', 'bottoms', 'dresses', 'jackets', 'shoes', 'accessories', 'activewear', 'other'])
    .withMessage('Catégorie invalide'),
  body('condition')
    .isIn(['excellent', 'good', 'fair', 'poor'])
    .withMessage('État invalide'),
  body('size')
    .isIn(['XS', 'S', 'M', 'L', 'XL', 'XXL', 'oneSize'])
    .withMessage('Taille invalide'),
  body('isExchangeable')
    .optional()
    .isBoolean()
    .withMessage('isExchangeable doit être un booléen'),

  handleValidationErrors,
];

/**
 * Exchange Validators
 */
const validateCreateExchange = [
  body('requestedItems')
    .isArray({ min: 1 })
    .withMessage('Au moins un article demandé est requis'),
  body('offeredItems')
    .isArray({ min: 1 })
    .withMessage('Au moins un article offert est requis'),
  body('moneyAmount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Le montant doit être un nombre positif'),

  handleValidationErrors,
];

/**
 * Review Validators
 */
const validateCreateReview = [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('La note doit être entre 1 et 5'),
  body('comment')
    .optional()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Le commentaire doit avoir entre 10 et 1000 caractères'),
  body('aspects')
    .optional()
    .isObject()
    .withMessage('Les aspects doivent être un objet'),

  handleValidationErrors,
];

/**
 * Message Validators
 */
const validateSendMessage = [
  body('recipientId')
    .notEmpty()
    .withMessage('Le destinataire est requis'),
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Le contenu du message est requis')
    .isLength({ max: 5000 })
    .withMessage('Le message ne peut pas dépasser 5000 caractères'),

  handleValidationErrors,
];

/**
 * Pagination Validators
 */
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('La page doit être un entier positif'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('La limite doit être entre 1 et 100'),

  handleValidationErrors,
];

/**
 * ID Parameter Validators
 */
const validateObjectId = [
  param('id')
    .matches(/^[0-9a-fA-F]{24}$/)
    .withMessage('ID invalide'),

  handleValidationErrors,
];

module.exports = {
  validateSignup,
  validateLogin,
  validateChangePassword,
  validateCreateItem,
  validateCreateExchange,
  validateCreateReview,
  validateSendMessage,
  validatePagination,
  validateObjectId,
  handleValidationErrors,
};
