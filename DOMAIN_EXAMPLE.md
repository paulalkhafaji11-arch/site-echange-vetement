// Exemple complet: Ajouter un nouveau domaine "Notifications"

/**
 * ============================================================
 * ÉTAPE 1: Créer la structure de fichiers
 * ============================================================
 */

/* Créer:
src/domains/notifications/
├── controller.js
├── service.js
├── validator.js
├── routes.js
└── models/
    └── notification.model.js
*/

/**
 * ============================================================
 * ÉTAPE 2: Créer le modèle (MongoDB)
 * ============================================================
 */

// src/domains/notifications/models/notification.model.js

const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ['exchange_proposed', 'exchange_accepted', 'message', 'review', 'badge'],
      required: true
    },
    title: {
      type: String,
      required: true
    },
    message: {
      type: String,
      required: true
    },
    data: {
      // Données supplémentaires selon le type
      // ex: {exchangeId: "...", itemId: "..."}
      type: mongoose.Schema.Types.Mixed
    },
    read: {
      type: Boolean,
      default: false,
      index: true
    },
    actionUrl: {
      type: String  // ex: /exchanges/123, /items/456
    }
  },
  {
    timestamps: true
  }
);

// Index pour requêtes efficaces
notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);

/**
 * ============================================================
 * ÉTAPE 3: Créer le service (logique métier)
 * ============================================================
 */

// src/domains/notifications/service.js

const Notification = require('./models/notification.model');
const AppError = require('../../utils/AppError');

exports.create = async (userId, notificationData) => {
  // Validation métier
  if (!userId || !notificationData.type) {
    throw new AppError(
      'User et type requis',
      400,
      'VALIDATION_ERROR'
    );
  }

  // Créer notification
  const notification = await Notification.create({
    user: userId,
    ...notificationData
  });

  // Optionnel: Appeler service externe
  // await emailService.sendNotification(user, notification);
  // await pushService.sendPush(user, notification);

  return notification;
};

exports.getUserNotifications = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;

  const [notifications, total] = await Promise.all([
    Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments({ user: userId })
  ]);

  return { data: notifications, total };
};

exports.markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findById(notificationId);

  if (!notification) {
    throw new AppError('Notification not found', 404, 'NOTIFICATION_NOT_FOUND');
  }

  // Vérifier propriété
  if (notification.user.toString() !== userId) {
    throw new AppError('Not authorized', 403, 'FORBIDDEN');
  }

  notification.read = true;
  await notification.save();

  return notification;
};

exports.markAllAsRead = async (userId) => {
  await Notification.updateMany(
    { user: userId, read: false },
    { read: true }
  );
};

exports.deleteNotification = async (notificationId, userId) => {
  const notification = await Notification.findById(notificationId);

  if (!notification) {
    throw new AppError('Notification not found', 404, 'NOTIFICATION_NOT_FOUND');
  }

  if (notification.user.toString() !== userId) {
    throw new AppError('Not authorized', 403, 'FORBIDDEN');
  }

  await Notification.deleteOne({ _id: notificationId });
};

exports.getUnreadCount = async (userId) => {
  const count = await Notification.countDocuments({
    user: userId,
    read: false
  });
  return count;
};

/**
 * ============================================================
 * ÉTAPE 4: Créer le contrôleur (routes HTTP)
 * ============================================================
 */

// src/domains/notifications/controller.js

const NotificationService = require('./service');

exports.list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await NotificationService.getUserNotifications(
      req.user._id,
      page,
      limit
    );
    res.paginated(result.data, page, limit, result.total);
  } catch (err) {
    next(err);
  }
};

exports.getUnread = async (req, res, next) => {
  try {
    const count = await NotificationService.getUnreadCount(req.user._id);
    res.success({ count });
  } catch (err) {
    next(err);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const notification = await NotificationService.markAsRead(
      req.params.id,
      req.user._id
    );
    res.success(notification, 'Marked as read');
  } catch (err) {
    next(err);
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    await NotificationService.markAllAsRead(req.user._id);
    res.success(null, 'All marked as read');
  } catch (err) {
    next(err);
  }
};

exports.delete = async (req, res, next) => {
  try {
    await NotificationService.deleteNotification(
      req.params.id,
      req.user._id
    );
    res.success(null, 'Notification deleted');
  } catch (err) {
    next(err);
  }
};

/**
 * ============================================================
 * ÉTAPE 5: Créer les validateurs
 * ============================================================
 */

// src/domains/notifications/validator.js

const Joi = require('joi');

const schemas = {
  create: Joi.object({
    type: Joi.string()
      .valid('exchange_proposed', 'exchange_accepted', 'message', 'review', 'badge')
      .required(),
    title: Joi.string().required(),
    message: Joi.string().required(),
    data: Joi.object().optional(),
    actionUrl: Joi.string().uri().optional()
  }),

  update: Joi.object({
    read: Joi.boolean().optional()
  })
};

module.exports = schemas;

/**
 * ============================================================
 * ÉTAPE 6: Créer les routes
 * ============================================================
 */

// src/domains/notifications/routes.js

const express = require('express');
const router = express.Router();
const controller = require('./controller');
const auth = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const schemas = require('./validator');

// Routes publiques: aucune

// Routes authentifiées
router.get('/', auth, controller.list);
router.get('/unread/count', auth, controller.getUnread);
router.put('/:id/read', auth, controller.markAsRead);
router.put('/read-all', auth, controller.markAllAsRead);
router.delete('/:id', auth, controller.delete);

module.exports = router;

/**
 * ============================================================
 * ÉTAPE 7: Enregistrer dans le registre des routes
 * ============================================================
 */

// src/routes/registry.js - ajouter cette ligne:

const registerRoutes = (app) => {
  // ... routes existantes ...
  
  // *** AJOUTER/Ajouter cette ligne: ***
  app.use('/api/v1/notifications', require('../domains/notifications/routes'));
};

/**
 * ============================================================
 * ÉTAPE 8: Utiliser depuis un autre service
 * ============================================================
 */

// Exemple: Créer notification quand un échange est accepté
// src/domains/exchanges/service.js

const NotificationService = require('../notifications/service');

exports.acceptExchange = async (exchangeId, userId) => {
  // ... logique acceptation ...

  // Créer notification pour l'autre participant
  await NotificationService.create(otherUserId, {
    type: 'exchange_accepted',
    title: 'Échange accepté!',
    message: 'Votre échange a été accepté.',
    data: { exchangeId },
    actionUrl: `/exchanges/${exchangeId}`
  });

  return exchange;
};

/**
 * ============================================================
 * ÉTAPE 9: Tester les endpoints
 * ============================================================
 */

// Tester avec CURL ou Postman:

/*
### Lister notifications
GET http://localhost:3000/api/v1/notifications
Authorization: Bearer {token}

### Compter non-lus
GET http://localhost:3000/api/v1/notifications/unread/count
Authorization: Bearer {token}

### Marquer comme lue
PUT http://localhost:3000/api/v1/notifications/{id}/read
Authorization: Bearer {token}

### Marquer tous comme lus
PUT http://localhost:3000/api/v1/notifications/read-all
Authorization: Bearer {token}

### Supprimer
DELETE http://localhost:3000/api/v1/notifications/{id}
Authorization: Bearer {token}
*/

/**
 * ============================================================
 * ÉTAPE 10: Tester unitairement
 * ============================================================
 */

// src/domains/notifications/__tests__/service.test.js

const NotificationService = require('../service');
const Notification = require('../models/notification.model');

jest.mock('../models/notification.model');

describe('NotificationService', () => {
  describe('create', () => {
    it('should create a notification', async () => {
      const mockNotification = {
        _id: '123',
        user: 'user-123',
        type: 'message',
        title: 'New message'
      };

      Notification.create.mockResolvedValue(mockNotification);

      const result = await NotificationService.create('user-123', {
        type: 'message',
        title: 'New message',
        message: 'You have a new message'
      });

      expect(result).toEqual(mockNotification);
      expect(Notification.create).toHaveBeenCalled();
    });

    it('should throw error if userId is missing', async () => {
      await expect(
        NotificationService.create(null, { type: 'message' })
      ).rejects.toThrow();
    });
  });

  // ... plus de tests ...
});

/**
 * ============================================================
 * RÉSUMÉ: Vous avez créé un domaine complet!
 * ============================================================
 */

const summary = {
  files_created: [
    'src/domains/notifications/models/notification.model.js',
    'src/domains/notifications/service.js',
    'src/domains/notifications/controller.js',
    'src/domains/notifications/validator.js',
    'src/domains/notifications/routes.js',
    'src/domains/notifications/__tests__/service.test.js'
  ],
  files_modified: [
    'src/routes/registry.js' // Ajouter 1 ligne
  ],
  endpoints_created: [
    'GET  /api/v1/notifications',
    'GET  /api/v1/notifications/unread/count',
    'PUT  /api/v1/notifications/:id/read',
    'PUT  /api/v1/notifications/read-all',
    'DELETE /api/v1/notifications/:id'
  ],
  next_steps: [
    '✅ Écrire tests',
    '✅ Intégrer avec autres domaines',
    '✅ Déployer',
    '✅ Monitorer'
  ]
};

module.exports = summary;
