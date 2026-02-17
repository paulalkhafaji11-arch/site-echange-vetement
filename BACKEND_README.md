# Backend Scalable - Guide de démarrage

## 🎯 Vue d'ensemble

Ce backend est structuré selon une **architecture modulaire par domaines** pour supporter :
- ✅ API REST pour web (React)
- ✅ API REST pour mobile (React Native / Flutter)
- ✅ Versionning API (`/api/v1`, futur `/api/v2`)
- ✅ Scalabilité aux microservices

---

## 📚 Documentation complète

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Structure détaillée et patterns
- **[API_MOBILE_GUIDE.md](./API_MOBILE_GUIDE.md)** - Guide intégration mobile + exemples

---

## 🚀 Démarrage rapide

### Installation
```bash
npm install
```

### Variables d'environnement
Créer `.env` à la racine :
```env
NODE_ENV=development
PORT=3000
MONGO_URI=mongodb://localhost:27017/swap-clothes
JWT_SECRET=your_secret_key_here
JWT_EXPIRES_IN=7d
```

### Lancer le serveur
```bash
npm start           # Production
npm run dev         # Développement avec nodemon
npm run test        # Tests
```

### Test health check
```bash
curl http://localhost:3000/health
```

Réponse :
```json
{
  "status": "ok",
  "service": "swap-clothes-api",
  "timestamp": "2026-02-14T10:30:00Z"
}
```

---

## 🏗️ Structure par domaine

```
src/
├── domains/                    # Option future
│   └── {domaine}/
│       ├── controllers/
│       ├── services/
│       ├── models/
│       ├── validators/
│       └── routes.js
│
├── routes/
│   ├── registry.js            # ← Enregistrement centralisé
│   ├── auth.js
│   ├── items.js
│   ├── exchanges.js
│   └── ...
│
├── middleware/
│   ├── auth.js                # Authentification JWT
│   ├── authorize.js           # Autorisation
│   ├── errorHandler.js        # Gestion erreurs
│   ├── validate.js            # Validation requête
│   ├── responseFormatter.js   # Format réponse unifié
│   └── requestLogger.js
│
├── utils/
│   ├── api-response.js        # Format réponses standardisées
│   ├── AppError.js            # Classes erreur
│   └── jwt.js                 # JWT helpers
│
├── config/
│   ├── index.js               # Variables env
│   ├── cors.config.js         # CORS par environnement
│   └── statuses.js            # Énumérations métier
│
├── app.js                     # Configuration Express (clean!)
└── index.js                   # Point d'entrée
```

---

## 🔗 Ajouter un nouveau domaine

### Étape 1: Créer les fichiers
```bash
mkdir -p src/domains/notifications
cd src/domains/notifications

# Créer structure
echo "" > routes.js
echo "" > controller.js
echo "" > service.js
mkdir models validators
```

### Étape 2: Implémenter `routes.js`
```javascript
// src/domains/notifications/routes.js
const express = require('express');
const controller = require('./controller');
const auth = require('../../middleware/auth');

const router = express.Router();

router.get('/', auth, controller.list);
router.post('/', auth, controller.create);
router.get('/:id', auth, controller.getOne);

module.exports = router;
```

### Étape 3: Enregistrer dans le registre
```javascript
// src/routes/registry.js
const registerRoutes = (app) => {
  // ... routes existantes
  
  // Ajouter cette ligne:
  app.use('/api/v1/notifications', require('../domains/notifications/routes'));
};
```

### Étape 4: Voilà! 🎉
L'endpoint est automatiquement disponible à `/api/v1/notifications`

---

## 📮 Format des requêtes/réponses

### Requête authentifiée
```http
GET /api/v1/items?page=1&limit=20
Authorization: Bearer eyJhbGc...
Content-Type: application/json
X-API-Version: v1
```

### Réponse de succès
```json
{
  "status": "success",
  "data": {...},
  "timestamp": "2026-02-14T10:30:00Z"
}
```

### Réponse paginée
```json
{
  "status": "success",
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 156,
    "pages": 8,
    "hasMore": true
  },
  "timestamp": "2026-02-14T10:30:00Z"
}
```

### Réponse d'erreur
```json
{
  "status": "error",
  "code": "ITEM_NOT_FOUND",
  "message": "Article non trouvé",
  "errors": null,
  "timestamp": "2026-02-14T10:30:00Z"
}
```

---

## 🔐 Sécurité

### Authentification
- JWT + Bearer token (voir `middleware/auth.js`)
- Refresh token support (endpoint `/api/v1/auth/refresh`)
- Token expiration configurable

### CORS par environnement
```javascript
// src/config/cors.config.js
// development: localhost:3000, localhost:8081 (mobile dev), etc.
// production: https://swap-clothes.com, https://app.swap-clothes.com
// staging: https://staging.swap-clothes.com
```

### Erreurs sécurisées
- Pas de stack trace en production
- Messages d'erreur génériques pour utilisateurs
- Logging détaillé coté serveur

---

## 📱 Prêt pour mobile

### Headers supportés
- `Authorization: Bearer {token}` ✅
- `X-API-Version: v1` ✅
- `X-Device-ID: {unique-id}` (optionnel, pour tracking)
- `X-App-Version: 1.0.0` (optionnel, pour analytics)

### Timeouts recommandés
```javascript
// Mobile: 30 secondes par requête
const MOBILE_TIMEOUT = 30000;
```

### Retry strategy
```javascript
// Exponential backoff: 1s, 2s, 4s, 8s...
// Max retries: 3
```

### Offline support
- Cache local des items
- Queue des actions hors ligne
- Syncing à la reconnexion
- (À implémenter côté client)

---

## 🧪 Tests

### Structure tests
```
src/domains/{domaine}/__tests__/
├── {domaine}.controller.test.js
├── {domaine}.service.test.js
└── {domaine}.integration.test.js
```

### Lancer tests
```bash
npm test                    # Tous
npm test -- items          # Un domaine
npm test -- --watch       # Mode watch
npm test -- --coverage    # Couverture
```

---

## 📊 Monitoring & Logs

### Logging automatique
- Morgan: Chaque requête HTTP
- Timestamps JSON: Chaque réponse
- Error Handler: Stack trace en dev, message générique en prod

### Ajouter logs personnalisés
```javascript
// Dans un service
console.log('[ItemService] Creating item...', data);
console.error('[ItemService] Error:', error);
```

---

## 🚢 Déploiement

### Production checklist
- [ ] `NODE_ENV=production`
- [ ] JWT_SECRET changé
- [ ] CORS origins mis à jour
- [ ] Base données sécurisée
- [ ] HTTPS forcé
- [ ] Logs centralisés (optionnel)

### Variables env production
```env
NODE_ENV=production
PORT=3000
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/swap-clothes
JWT_SECRET=use-strong-random-string-min-32-chars
JWT_EXPIRES_IN=7d
```

---

## 🔄 CI/CD (Bonus)

### GitHub Actions exemple
```yaml
name: API Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm install
      - run: npm test
      - run: npm run lint
```

---

## 🤝 Contribution

Pour ajouter une feature:
1. Créer une branche feature (`git checkout -b feature/items-search`)
2. Implémenter dans le domaine approprié
3. Ajouter tests
4. Créer PR avec description

---

## 📞 Support

- 📖 Docs: `./ARCHITECTURE.md` et `./API_MOBILE_GUIDE.md`
- 💬 Chat: [Slack workspace](https://slack.com)
- 🐛 Issues: GitHub Issues
