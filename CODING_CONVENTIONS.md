/**
 * src/conventions.js
 * Conventions de code + patterns utilisés dans ce backend
 * À référencer lors du développement
 */

/**
 * ============================================================
 * 1. STRUCTURE D'UN CONTRÔLEUR
 * ============================================================
 */

// BAD:
const badController = {
  async create(req, res) {
    const data = req.body;
    const item = new Item(data);
    await item.save();
    res.json(item);
  }
};

// GOOD:
const goodController = {
  // 1. Try-catch systématique
  // 2. Déléguer logique métier au service
  // 3. Formater réponse avec res.success()
  // 4. Passer erreurs au next()
  async create(req, res, next) {
    try {
      const item = await ItemService.create(req.body);
      res.success(item, 'Item créé', 201);
    } catch (err) {
      next(err); // Erreur handler s'en charge
    }
  }
};

/**
 * ============================================================
 * 2. STRUCTURE D'UN SERVICE
 * ============================================================
 */

const ItemServiceExample = {
  // Services contiennent toute la logique métier
  // Pas de req/res/next
  // Retourner données ou lever AppError

  async create(data) {
    // Validation
    if (!data.titre) {
      throw new AppError('Titre requis', 400, 'VALIDATION_ERROR');
    }

    // Logique métier
    const item = await Item.create(data);
    
    // Si besoin appel service externe
    // const matchingScore = await matching.analyze(item);

    return item;
  },

  async findWithMatches(itemId) {
    const item = await Item.findById(itemId);
    if (!item) {
      throw new AppError('Item not found', 404, 'ITEM_NOT_FOUND');
    }
    
    // Appel autre service (composition)
    const matches = await matchingService.findMatches(item);
    
    return { item, matches };
  }
};

/**
 * ============================================================
 * 3. GESTION DES ERREURS
 * ============================================================
 */

const AppErrorExample = {
  // Format standardisé
  throw new AppError(
    message = 'User-friendly message',
    statusCode = 400,
    code = 'ERROR_CODE' // Unique code pour mobile/web parsing
  );

  // Exemples:
  // throw new AppError('Email déjà utilisé', 400, 'DUPLICATE_EMAIL');
  // throw new AppError('Item non trouvé', 404, 'ITEM_NOT_FOUND');
  // throw new AppError('Pas de permission', 403, 'FORBIDDEN');
};

/**
 * ============================================================
 * 4. VALIDATION REQUÊTE
 * ============================================================
 */

// Option 1: Joi (recommandé)
const createSchema = Joi.object({
  titre: Joi.string().required(),
  prix: Joi.number().min(100).required(),
  marque: Joi.string().optional(),
});

// Option 2: Custom validator
const validateCreate = (req, res, next) => {
  if (!req.body.titre) {
    return res.status(400).json({
      status: 'error',
      code: 'VALIDATION_ERROR',
      errors: [{ field: 'titre', message: 'Requis' }]
    });
  }
  next();
};

/**
 * ============================================================
 * 5. ROUTES
 * ============================================================
 */

const routesExample = `
const router = express.Router();
const controller = require('./controller');
const auth = require('../../middleware/auth');
const validate = require('../../middleware/validate');

// Routes publiques
router.get('/', controller.list);

// Routes authentifiées
router.post('/', auth, controller.create);
router.get('/:id', auth, controller.getOne);
router.put('/:id', auth, controller.update);
router.delete('/:id', auth, controller.delete);

module.exports = router;
`;

/**
 * ============================================================
 * 6. MIDDLEWARE CUSTOM
 * ============================================================
 */

const customMiddleware = {
  // Auth: Vérifier JWT + ajouter user à req
  async auth(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) throw new AppError('Token requis', 401, 'UNAUTHORIZED');
    
    const user = jwt.verify(token);
    req.user = user;
    next();
  },

  // Authorize: Vérifier permissions
  authorize(permission) {
    return (req, res, next) => {
      if (!req.user.permissions.includes(permission)) {
        throw new AppError('Pas de permission', 403, 'FORBIDDEN');
      }
      next();
    };
  },

  // Validate: Vérifier schéma
  validate(schema) {
    return (req, res, next) => {
      const { error, value } = schema.validate(req.body);
      if (error) {
        throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', error.details);
      }
      req.validated = value;
      next();
    };
  }
};

/**
 * ============================================================
 * 7. NOMMAGE CONVENTIONS
 * ============================================================
 */

const namingConventions = {
  // Dossiers: kebab-case
  // src/routes/user-management/

  // Fichiers: kebab-case ou camelCase
  // user.controller.js
  // user.service.js
  // user.validator.js

  // Classes: PascalCase
  // class ItemService
  // class UserController

  // Variables: camelCase
  // const itemId = 'abc123';

  // Constantes: UPPER_SNAKE_CASE
  // const MAX_ITEMS_PER_PAGE = 100;

  // Databases IDs: _id (MongoDB default)
  // item._id

  // Timestamps: createdAt, updatedAt (MongoDB auto)
  // item.createdAt = new Date();

  // Booléans: is*, has*
  // user.isVerified = true;
  // item.hasImages = true;

  // Setters/Getters: get*, set*
  // getPrice() {}
  // setPrice() {}

  // Handlers: handle*, on*
  // handleError() {}
  // onUserCreated() {}
};

/**
 * ============================================================
 * 8. COMMENTAIRES CODE
 * ============================================================
 */

const commentingStyle = `
// ✅ BON: Expliquer le WHY, pas le WHAT

// Limiter à 20 items par page pour éviter timeout DB
const ITEMS_PER_PAGE = 20;

// ❌ MAUVAIS: Code auto-explicatif, inutile

// Ajouter 100 au prix
price = price + 100;

// ✅ DOCUMENTAR FONCTIONS

/**
 * Trouver les articles équivalents
 * @param {String} itemId - ID article
 * @param {Object} options - Options de recherche
 * @param {Number} options.limit - Max résultats (defaut 6)
 * @param {Number} options.maxDistance - Écart de prix % (defaut 30)
 * @returns {Promise<Array>} Articles avec matchScore
 * @throws {AppError} Si item non trouvé
 */
async function findMatches(itemId, options = {}) {
  // ...
}
`;

/**
 * ============================================================
 * 9. EXEMPLE COMPLET: Domaine Items
 * ============================================================
 */

const completeExample = {
  // structure:
  routes_js: `
    // src/routes/items.js
    const router = express.Router();
    const controller = require('../controllers/itemController');
    const auth = require('../middleware/auth');
    const validate = require('../middleware/validate');
    const { createSchema, updateSchema } = require('../validators/item');

    router.get('/', controller.list);
    router.get('/stats/filters', controller.getFilterStats);
    router.get('/:id/matching', auth, controller.getMatchingItems);
    router.get('/:id/matching-stats', auth, controller.getMatchingStats);
    router.get('/:id', controller.getOne);
    router.post('/', auth, validate(createSchema), controller.create);
    router.put('/:id', auth, validate(updateSchema), controller.update);
    router.delete('/:id', auth, controller.delete);

    module.exports = router;
  `,

  controller_js: `
    // src/controllers/itemController.js
    const ItemService = require('../services/itemService');

    exports.list = async (req, res, next) => {
      try {
        const { page = 1, limit = 20 } = req.query;
        const items = await ItemService.list(page, limit);
        res.paginated(items.data, page, limit, items.total);
      } catch (err) {
        next(err);
      }
    };

    exports.create = async (req, res, next) => {
      try {
        const item = await ItemService.create(req.body, req.user._id);
        res.success(item, 'Item créé', 201);
      } catch (err) {
        next(err);
      }
    };
  `,

  service_js: `
    // src/services/itemService.js
    const Item = require('../models/Item');
    const AppError = require('../utils/AppError');

    exports.create = async (data, userId) => {
      // Valider données (optionnel si déjà validé par middleware)
      if (!data.titre) {
        throw new AppError('Titre requis', 400, 'VALIDATION_ERROR');
      }

      // Ajouter owner
      data.owner = userId;

      // Créer
      const item = await Item.create(data);

      // Peut appeler autres services
      // await notificationService.itemCreated(item);

      return item;
    };
  `
};

/**
 * ============================================================
 * 10. CHECKLIST AVANT COMMIT
 * ============================================================
 */

const preCommitChecklist = [
  '✅ Erreurs gérées avec AppError + code unique',
  '✅ Try-catch dans contrôleurs + next(err)',
  '✅ Logique métier dans services (pas controllers)',
  '✅ Routes ordonnées (spécifiques avant génériques)',
  '✅ Validation dans middleware',
  '✅ Commentaires JSDoc pour fonctions publiques',
  '✅ Noms descriptifs (getItemsForUser pas getItems)',
  '✅ Tests unitaires pour services',
  '✅ Tests intégration pour contrôleurs',
  '✅ Aucun console.log() en production (utiliser logger)'
];

module.exports = {
  completeExample,
  namingConventions,
  preCommitChecklist
};
