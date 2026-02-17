# 🔨 PLAN D'IMPLÉMENTATION - 30 Jours

## Vue d'Ensemble

```
Week 1: Sécurité + Notifications
Week 2: Admin + Modération
Week 3: Paiements + Emails
Week 4: Polish + Tests
```

---

## SEMAINE 1: SÉCURITÉ & NOTIFICATIONS

### 📦 Nouvelles Dépendances
```bash
npm install express-rate-limit helmet compression csrf bcryptjs nodemailer
npm install express-async-errors redis
npm install --save-dev jest supertest
```

### 1️⃣ Amélioration Sécurité (2-3 heures)

#### A. Ajouter Helmet & Rate Limiting
**Fichier:** `middlewares/security.js`
```javascript
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');

// General rate limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: 'Trop de requêtes, réessayez plus tard'
});

// Auth rate limiter (stricter)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // 5 login attempts per 15 minutes
  skipSuccessfulRequests: true
});

// API limiter
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30 // 30 requests per minute
});

module.exports = {
  helmet: helmet(),
  compression: compression(),
  generalLimiter,
  authLimiter,
  apiLimiter
};
```

**Modifications app.js:**
```javascript
const { helmet, compression, generalLimiter, authLimiter, apiLimiter } = require('./middlewares/security');

// Ajouter AVANT les routes:
app.use(helmet());
app.use(compression());
app.use(generalLimiter);

// Sur auth routes:
router.post('/login', authLimiter, ...)
router.post('/signup', authLimiter, ...)

// Sur API routes:
apiV1.use(apiLimiter);
```

#### B. Ajouter Email Verification
**Fichier:** `services/emailService.js`
```javascript
const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      }
    });
  }

  async sendVerificationEmail(email, token) {
    const verificationUrl = `${process.env.CLIENT_URL}/verify?token=${token}`;
    
    return this.transporter.sendMail({
      to: email,
      subject: 'Vérifiez votre email',
      html: `<a href="${verificationUrl}">Cliquez ici pour vérifier</a>`
    });
  }

  async sendResetEmail(email, token) {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
    
    return this.transporter.sendMail({
      to: email,
      subject: 'Réinitialiser votre mot de passe',
      html: `<a href="${resetUrl}">Réinitialiser le mot de passe</a>`
    });
  }
}

module.exports = new EmailService();
```

#### C. Ajouter Verification Token au User Model
**Modification:** `models/User.js`
```javascript
// Ajouter au schema:
emailVerificationToken: {
  type: String,
},
emailVerificationExpires: {
  type: Date,
},
emailVerified: {
  type: Boolean,
  default: false
},
passwordResetToken: {
  type: String,
},
passwordResetExpires: {
  type: Date,
},
```

### 2️⃣ Notification System (4-5 heures)

#### A. Créer Notification Model
**Fichier:** `models/Notification.js`
```javascript
const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  type: {
    type: String,
    enum: ['exchange_request', 'exchange_accepted', 'exchange_declined',
            'shipment_sent', 'shipment_received', 'review_received',
            'message_received', 'new_match', 'item_liked'],
    required: true
  },
  
  // Links to related entities
  exchange: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exchange'
  },
  message: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item'
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Content
  title: String,
  content: String,
  
  // Status
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Index for efficient queries
NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ recipient: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);
```

#### B. Créer Notification Controller
**Fichier:** `controllers/notificationController.js`
```javascript
const Notification = require('../models/Notification');
const { sendResponse, sendErrorResponse } = require('../utils/response');
const AppError = require('../utils/AppError');
const { asyncHandler } = require('../middlewares/errorHandler');

exports.getNotifications = asyncHandler(async (req, res) => {
  const { limit = 20, skip = 0, unreadOnly = false } = req.query;
  
  const query = { recipient: req.user._id };
  if (unreadOnly === 'true') query.isRead = false;
  
  const notifications = await Notification.find(query)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip(parseInt(skip))
    .populate('exchange item user message');
  
  const total = await Notification.countDocuments(query);
  const unreadCount = await Notification.countDocuments({ 
    recipient: req.user._id, 
    isRead: false 
  });
  
  sendResponse(res, 200, 'Notifications retrieved', notifications, {
    total,
    unreadCount,
    limit: parseInt(limit),
    skip: parseInt(skip)
  });
});

exports.markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const notification = await Notification.findByIdAndUpdate(
    id,
    { isRead: true, readAt: new Date() },
    { new: true }
  );
  
  if (!notification) {
    throw new AppError('Notification not found', 404);
  }
  
  sendResponse(res, 200, 'Notification marked as read', notification);
});

exports.markAllAsRead = asyncHandler(async (req, res) => {
  const now = new Date();
  
  const result = await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { isRead: true, readAt: now }
  );
  
  sendResponse(res, 200, 'All notifications marked as read', {
    modifiedCount: result.modifiedCount
  });
});

exports.deleteNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  const notification = await Notification.findByIdAndDelete(id);
  
  if (!notification) {
    throw new AppError('Notification not found', 404);
  }
  
  sendResponse(res, 200, 'Notification deleted', {});
});

module.exports = exports;
```

#### C. Créer Notification Routes
**Fichier:** `routes/notifications.js`
```javascript
const express = require('express');
const { authMiddleware } = require('../middlewares/auth');
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification
} = require('../controllers/notificationController');

const router = express.Router();

// All require authentication
router.use(authMiddleware);

router.get('/', getNotifications);
router.put('/:id/read', markAsRead);
router.put('/read-all', markAllAsRead);
router.delete('/:id', deleteNotification);

module.exports = router;
```

#### D. Créer Notification Service
**Fichier:** `services/notificationService.js`
```javascript
const Notification = require('../models/Notification');

class NotificationService {
  async notify(recipientId, type, data = {}) {
    try {
      const notification = new Notification({
        recipient: recipientId,
        type,
        exchange: data.exchange,
        message: data.message,
        item: data.item,
        user: data.user,
        title: data.title,
        content: data.content
      });
      
      return await notification.save();
    } catch (error) {
      console.error('Error creating notification:', error);
    }
  }

  async notifyExchangeRequest(recipientId, exchangeId, requesterId) {
    return this.notify(recipientId, 'exchange_request', {
      exchange: exchangeId,
      user: requesterId,
      title: 'Nouvelle demande d\'échange',
      content: 'Quelqu\'un veut échanger avec vous'
    });
  }

  async notifyMessage(recipientId, messageId, senderId) {
    return this.notify(recipientId, 'message_received', {
      message: messageId,
      user: senderId,
      title: 'Nouveau message',
      content: 'Vous avez reçu un message'
    });
  }

  async notifyShipmentSent(recipientId, exchangeId) {
    return this.notify(recipientId, 'shipment_sent', {
      exchange: exchangeId,
      title: 'Expédition envoyée',
      content: 'Votre article a été expédié'
    });
  }

  async notifyReviewReceived(recipientId, exchangeId) {
    return this.notify(recipientId, 'review_received', {
      exchange: exchangeId,
      title: 'Nouvel avis reçu',
      content: 'Vous avez reçu un nouvel avis'
    });
  }
}

module.exports = new NotificationService();
```

### 3️⃣ Favorite Model & Controller (2-3 heures)

#### A. Créer Favorite Model
**Fichier:** `models/Favorite.js`
```javascript
const mongoose = require('mongoose');

const FavoriteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Unique compound index
FavoriteSchema.index({ user: 1, item: 1 }, { unique: true });
FavoriteSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Favorite', FavoriteSchema);
```

#### B. Créer Favorite Controller & Routes
**Fichier:** `controllers/favoriteController.js`
```javascript
const Favorite = require('../models/Favorite');
const Item = require('../models/Item');
const { sendResponse } = require('../utils/response');
const AppError = require('../utils/AppError');
const { asyncHandler } = require('../middlewares/errorHandler');

exports.addFavorite = asyncHandler(async (req, res) => {
  const { itemId } = req.body;
  
  // Check if item exists
  const item = await Item.findById(itemId);
  if (!item) throw new AppError('Item not found', 404);
  
  // Check if already favorited
  let favorite = await Favorite.findOne({
    user: req.user._id,
    item: itemId
  });
  
  if (favorite) {
    throw new AppError('Item already in favorites', 400);
  }
  
  // Create favorite
  favorite = await Favorite.create({
    user: req.user._id,
    item: itemId
  });
  
  // Update item favorite count
  await Item.findByIdAndUpdate(itemId, {
    $inc: { favoriteCount: 1 }
  });
  
  sendResponse(res, 201, 'Item added to favorites', favorite);
});

exports.removeFavorite = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  
  const favorite = await Favorite.findOneAndDelete({
    user: req.user._id,
    item: itemId
  });
  
  if (!favorite) {
    throw new AppError('Item not in favorites', 404);
  }
  
  // Update item favorite count
  await Item.findByIdAndUpdate(itemId, {
    $inc: { favoriteCount: -1 }
  });
  
  sendResponse(res, 200, 'Item removed from favorites', {});
});

exports.getFavorites = asyncHandler(async (req, res) => {
  const { limit = 20, skip = 0 } = req.query;
  
  const favorites = await Favorite.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip(parseInt(skip))
    .populate('item', 'title price images category condition');
  
  const total = await Favorite.countDocuments({ user: req.user._id });
  
  sendResponse(res, 200, 'Favorites retrieved', favorites, {
    total,
    limit: parseInt(limit),
    skip: parseInt(skip)
  });
});

exports.isFavorited = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  
  const favorite = await Favorite.findOne({
    user: req.user._id,
    item: itemId
  });
  
  sendResponse(res, 200, 'Check complete', {
    isFavorited: !!favorite
  });
});

module.exports = exports;
```

**Fichier:** `routes/favorites.js`
```javascript
const express = require('express');
const { authMiddleware } = require('../middlewares/auth');
const {
  addFavorite,
  removeFavorite,
  getFavorites,
  isFavorited
} = require('../controllers/favoriteController');

const router = express.Router();
router.use(authMiddleware);

router.post('/add', addFavorite);
router.delete('/remove/:itemId', removeFavorite);
router.get('/', getFavorites);
router.get('/:itemId/is-favorited', isFavorited);

module.exports = router;
```

---

## SEMAINE 2: ADMIN & MODÉRATION

### 1️⃣ Report/Moderation Model

**Fichier:** `models/Report.js`
```javascript
const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  reportedUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reportedItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item'
  },
  reportedExchange: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exchange'
  },
  
  reason: {
    type: String,
    enum: ['spam', 'inappropriate', 'fraudulent', 'counterfeit', 'other'],
    required: true
  },
  
  description: {
    type: String,
    required: true,
    minlength: 10,
    maxlength: 2000
  },
  
  status: {
    type: String,
    enum: ['open', 'investigating', 'resolved', 'rejected'],
    default: 'open'
  },
  
  resolution: String,
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  resolvedAt: Date,
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

ReportSchema.index({ status: 1, createdAt: -1 });
ReportSchema.index({ reportedUser: 1 });
ReportSchema.index({ reportedItem: 1 });

module.exports = mongoose.model('Report', ReportSchema);
```

### 2️⃣ Admin Controller

**Fichier:** `controllers/adminController.js` (template)
```javascript
const User = require('../models/User');
const Item = require('../models/Item');
const Report = require('../models/Report');
const Exchange = require('../models/Exchange');
const { sendResponse } = require('../utils/response');
const AppError = require('../utils/AppError');
const { asyncHandler } = require('../middlewares/errorHandler');

// User Management
exports.getAllUsers = asyncHandler(async (req, res) => {
  const { limit = 20, skip = 0, search } = req.query;
  
  const query = {};
  if (search) query.$or = [
    { firstName: new RegExp(search, 'i') },
    { email: new RegExp(search, 'i') }
  ];
  
  const users = await User.find(query)
    .select('-password')
    .limit(parseInt(limit))
    .skip(parseInt(skip));
  
  const total = await User.countDocuments(query);
  
  sendResponse(res, 200, 'Users retrieved', users, { total });
});

exports.deactivateUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { reason } = req.body;
  
  const user = await User.findByIdAndUpdate(userId, {
    isActive: false,
    deactivationReason: reason
  }, { new: true });
  
  if (!user) throw new AppError('User not found', 404);
  
  sendResponse(res, 200, 'User deactivated', user);
});

// Report Management
exports.getReports = asyncHandler(async (req, res) => {
  const { status = 'open', limit = 20, skip = 0 } = req.query;
  
  const reports = await Report.find({ status })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .skip(parseInt(skip))
    .populate('reporter reportedUser reportedItem reportedExchange');
  
  const total = await Report.countDocuments({ status });
  
  sendResponse(res, 200, 'Reports retrieved', reports, { total });
});

exports.resolveReport = asyncHandler(async (req, res) => {
  const { reportId } = req.params;
  const { resolution, action } = req.body;
  
  const report = await Report.findByIdAndUpdate(reportId, {
    status: 'resolved',
    resolution,
    resolvedBy: req.user._id,
    resolvedAt: new Date()
  }, { new: true });
  
  if (!report) throw new AppError('Report not found', 404);
  
  // Apply action if needed (ban user, remove item, etc)
  // ...
  
  sendResponse(res, 200, 'Report resolved', report);
});

module.exports = exports;
```

---

## SEMAINE 3: PAIEMENTS & EMAILS

### Stripe Integration Template
```javascript
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Create payment intent
exports.createPaymentIntent = asyncHandler(async (req, res) => {
  const { transactionId, amount } = req.body;
  
  const intent = await stripe.paymentIntents.create({
    amount: amount * 100, // cents
    currency: 'eur',
    metadata: {
      transactionId,
      userId: req.user._id
    }
  });
  
  sendResponse(res, 201, 'Payment intent created', {
    clientSecret: intent.client_secret
  });
});

// Webhook handler
exports.handleStripeWebhook = asyncHandler(async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const event = stripe.webhooks.constructEvent(
    req.body,
    sig,
    process.env.STRIPE_WEBHOOK_SECRET
  );
  
  switch (event.type) {
    case 'payment_intent.succeeded':
      // Update transaction status
      break;
    case 'payment_intent.payment_failed':
      // Handle failure
      break;
  }
  
  res.json({ received: true });
});
```

---

## SEMAINE 4: POLISH & TESTS

### Unit Test Example (Jest)
```javascript
describe('Notification Service', () => {
  it('should create notification', async () => {
    const notification = await notificationService.notify(
      userId,
      'exchange_request',
      { exchange: exchangeId }
    );
    
    expect(notification).toBeDefined();
    expect(notification.type).toBe('exchange_request');
  });
  
  it('should mark notification as read', async () => {
    const notification = await Notification.findByIdAndUpdate(
      notifId,
      { isRead: true }
    );
    
    expect(notification.isRead).toBe(true);
  });
});
```

---

## 📋 CHECKLIST D'IMPLÉMENTATION

### Semaine 1
- [ ] Installer dépendances sécurité
- [ ] Implémenter Rate Limiting
- [ ] Ajouter Helmet middleware
- [ ] Créer Notification Model
- [ ] Créer Notification Controller
- [ ] Créer Notification Routes
- [ ] Créer Notification Service
- [ ] Créer Favorite Model
- [ ] Créer Favorite Controller/Routes
- [ ] Intégrer notifications dans Exchange controller

### Semaine 2
- [ ] Créer Report Model
- [ ] Créer Admin Controller
- [ ] Créer Admin Routes
- [ ] Implémenter Report API
- [ ] Ajouter middleware d'authentification admin
- [ ] Créer audit logging

### Semaine 3
- [ ] Installer Stripe SDK
- [ ] Implémenter Payment Controller
- [ ] Configurer Webhook Stripe
- [ ] Créer Email Service
- [ ] Ajouter verification email workflow
- [ ] Ajouter password reset workflow

### Semaine 4
- [ ] Tests unitaires (30% couverture)
- [ ] Tests intégration (critical paths)
- [ ] Documentation API Swagger
- [ ] Performance testing
- [ ] Security audit
- [ ] Deploy test

---

**Temps estimé total: 80-100 heures (2-3 développeurs, 2-3 semaines)**

---

Suivez ce plan pour transformer votre MVP en produit production-ready! 🚀
