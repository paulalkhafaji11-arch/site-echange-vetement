# Architecture Backend - Swap Clothes Platform

## 🏗️ Vue d'ensemble

Backend modulaire et scalable basé sur une **architecture en domaines** pour supporter l'évolution vers une application mobile.

```
API v1 (REST)
    ↓
Routes (Domaines)
    ↓
Controllers (Logique HTTP)
    ↓
Services (Logique métier)
    ↓
Models (Données MongoDB)
```

---

## 📁 Structure des dossiers

```
src/
├── index.js                    # Point d'entrée serveur
├── app.js                      # Configuration Express + middleware global
├── config/                     # Configuration centralisée
│   ├── index.js               # Variables d'environnement
│   └── statuses.js            # Énumérations métier
│
├── domains/                    # Architecture par domaine (scalable)
│   ├── auth/                   # Authentification & autorisation
│   │   ├── controllers/auth.controller.js
│   │   ├── services/auth.service.js
│   │   ├── middleware/auth.middleware.js
│   │   ├── validators/auth.validator.js
│   │   └── routes.js
│   │
│   ├── users/                  # Gestion des utilisateurs
│   │   ├── controllers/users.controller.js
│   │   ├── models/user.model.js
│   │   ├── services/user.service.js
│   │   ├── validators/user.validator.js
│   │   └── routes.js
│   │
│   ├── items/                  # Gestion des articles de vêtements
│   │   ├── controllers/items.controller.js
│   │   ├── models/item.model.js
│   │   ├── services/
│   │   │   ├── item.service.js
│   │   │   ├── matching.service.js    # Recommandations/matching
│   │   │   └── filter.service.js      # Filtres avancés
│   │   ├── validators/item.validator.js
│   │   └── routes.js
│   │
│   ├── exchanges/              # Gestion des échanges
│   │   ├── controllers/exchange.controller.js
│   │   ├── models/exchange.model.js
│   │   ├── services/
│   │   │   ├── exchange.service.js
│   │   │   ├── escrow.service.js      # Gestion des blocages
│   │   │   └── shipment.service.js    # Tracking des envois
│   │   ├── validators/exchange.validator.js
│   │   └── routes.js
│   │
│   ├── messages/               # Système de messagerie
│   │   ├── controllers/message.controller.js
│   │   ├── models/message.model.js
│   │   ├── services/message.service.js
│   │   ├── validators/message.validator.js
│   │   └── routes.js
│   │
│   ├── reviews/                # Système d'avis & badges
│   │   ├── controllers/review.controller.js
│   │   ├── models/review.model.js
│   │   ├── models/badge.model.js
│   │   ├── services/
│   │   │   ├── review.service.js
│   │   │   └── badge.service.js
│   │   ├── validators/review.validator.js
│   │   └── routes.js
│   │
│   └── uploads/                # Gestion des fichiers
│       ├── controllers/upload.controller.js
│       ├── services/upload.service.js
│       └── routes.js
│
├── middleware/                 # Middleware global
│   ├── auth.js                # Authentification
│   ├── authorize.js           # Autorisation
│   ├── errorHandler.js        # Gestion erreurs centralisée
│   ├── validate.js            # Validation requête
│   └── requestLogger.js       # Logging (optionnel)
│
├── models/                     # Modèles partagés (legacy)
│   └── ... (migrer vers domains/)
│
├── utils/                      # Utilitaires transversaux
│   ├── AppError.js            # Classes d'erreur personnalisées
│   ├── jwt.js                 # JWT helpers
│   ├── validators.js          # Fonctions de validation communes
│   └── formatters.js          # Formatage réponse API
│
└── routes/
    └── index.js               # Registre routes centralisé
```

---

## 🔌 Système de routes modularisé

### Enregistrement des routes (Router Registry Pattern)

```javascript
// src/routes/index.js
const registerRoutes = (app) => {
  // Domaine Auth
  app.use('/api/v1/auth', require('../domains/auth/routes'));
  
  // Domaine Users
  app.use('/api/v1/users', require('../domains/users/routes'));
  
  // Domaine Items
  app.use('/api/v1/items', require('../domains/items/routes'));
  
  // Domaine Exchanges
  app.use('/api/v1/exchanges', require('../domains/exchanges/routes'));
  
  // Domaine Messages
  app.use('/api/v1/messages', require('../domains/messages/routes'));
  
  // Domaine Reviews
  app.use('/api/v1/reviews', require('../domains/reviews/routes'));
  
  // Domaine Uploads
  app.use('/api/v1/uploads', require('../domains/uploads/routes'));
  
  // Health check
  app.get('/health', (req, res) => res.json({ status: 'ok' }));
};

module.exports = registerRoutes;
```

---

## 📡 Contrat API (v1)

### Domaines et endpoints principaux

| Domaine | Endpoint | Méthodes | Authentification |
|---------|----------|----------|------------------|
| **Auth** | `/api/v1/auth` | POST signup, login, logout, refresh | ❌ Public |
| **Users** | `/api/v1/users` | GET profile, PUT update, POST block | ✅ Privé |
| **Items** | `/api/v1/items` | GET list, POST create, PUT update, DELETE | ✅ Privé |
| **Items Matching** | `/api/v1/items/:id/matching` | GET recommendations | ✅ Privé |
| **Exchanges** | `/api/v1/exchanges` | GET list, POST create, PUT update status | ✅ Privé |
| **Messages** | `/api/v1/messages` | GET list, POST send | ✅ Privé |
| **Reviews** | `/api/v1/reviews` | GET list, POST create | ✅ Privé |
| **Uploads** | `/api/v1/uploads` | POST file, GET file | ✅ Privé |

---

## 🔐 Sécurité API

### Middleware global (appliqué à tous les endpoints)
```javascript
// src/app.js
app.use(helmet());              // Headers de sécurité
app.use(cors());                // CORS (configurable pour mobile)
app.use(express.json());        // Parser JSON
app.use(morgan('dev'));         // Logging requête
```

### Authentification par domaine
```javascript
// Dans chaque domaine, exemple: domains/users/routes.js
const router = express.Router();
const auth = require('../../middleware/auth');

router.get('/me', auth, userController.getProfile);
router.put('/me', auth, userController.updateProfile);
```

### Gestion centralisée des erreurs
```javascript
// Middleware global qui rattrape TOUTES les erreurs
app.use(errorHandler);

// Format de réponse erreur cohérent
{
  "status": "error",
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": [...]
}
```

---

## 📦 Pattern de domaine

Chaque domaine suit ce pattern pour la cohérence :

### 1. Routes (`routes.js`)
```javascript
const express = require('express');
const Controller = require('./controller');
const auth = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const { schema } = require('./validators');

const router = express.Router();

router.post('/', validate(schema.create), Controller.create);
router.get('/:id', auth, Controller.getById);

module.exports = router;
```

### 2. Controller
```javascript
const Service = require('./service');

exports.create = async (req, res, next) => {
  try {
    const data = await Service.create(req.body);
    res.status(201).json({ status: 'success', data });
  } catch (err) {
    next(err);
  }
};
```

### 3. Service
```javascript
// Logique métier pure, pas d'Express
exports.create = async (data) => {
  // Validation, transformation, appel DB, etc.
  const item = await Model.create(data);
  return item;
};
```

### 4. Model (MongoDB)
```javascript
const schema = new Schema({
  // Champs
});

module.exports = mongoose.model('Item', schema);
```

---

## 🚀 Prêt pour mobile app

### Headers de réponse standards
```http
Content-Type: application/json
X-API-Version: v1
X-Timestamp: 2026-02-14T10:30:00Z
```

### Format de réponse unifié
```javascript
// Succès
{
  "status": "success",
  "data": {...},
  "timestamp": "2026-02-14T10:30:00Z"
}

// Erreur
{
  "status": "error",
  "code": "ITEM_NOT_FOUND",
  "message": "Article non trouvé",
  "timestamp": "2026-02-14T10:30:00Z"
}

// Pagination
{
  "status": "success",
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "pages": 8
  }
}
```

### Configuration CORS pour mobile
```javascript
// src/app.js
app.use(cors({
  origin: [
    'http://localhost:3000',        // Frontend web
    'http://localhost:8081',        // Dev mobile (React Native)
    'https://app.swap-clothes.com'  // Production mobile
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

---

## 🔄 Cycle de vie requête

```
1. Request HTTP
    ↓
2. Middleware global (helmet, cors, parser)
    ↓
3. Router matcher → Domaine approprié
    ↓
4. Middleware local (auth, validate)
    ↓
5. Controller → Service → Model
    ↓
6. Formatage réponse
    ↓
7. Response HTTP
    ↓
[Si erreur] → Error Handler Middleware
```

---

## 📈 Scalabilité future

### Pour ajouter un nouveau domaine :

1. Créer dossier `src/domains/{new-domain}/`
2. Implémenter structure : `routes.js`, `controller.js`, `service.js`, `models/`
3. Ajouter dans `src/routes/index.js` :
```javascript
app.use('/api/v1/{new-domain}', require('../domains/{new-domain}/routes'));
```
4. Ajouter tests unitaires pour le domaine
5. Documenté dans cette architecture

### Prêt pour :
- ✅ App mobile (React Native / Flutter)
- ✅ Versionning API (`/api/v2` si besoin)
- ✅ Microservices (chaque domaine = service)
- ✅ GraphQL (alternative REST)
- ✅ Rate limiting par domaine
- ✅ Analytics par endpoint

---

## 🧪 Testing

Chaque domaine a son dossier `__tests__/` :
```
domains/items/__tests__/
├── item.controller.test.js
├── item.service.test.js
└── item.integration.test.js
```

---

## 📚 Liens utiles

- [Express Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [REST API Design](https://restfulapi.net/)
- [API Versioning Strategies](https://www.baeldung.com/rest-versioning)
