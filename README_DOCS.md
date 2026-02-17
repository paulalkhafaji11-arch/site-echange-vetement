<!-- README.md racine - Vue d'ensemble complète du projet -->

# 🧥 Swap Clothes - Plateforme d'échange de vêtements

**Backend scalable**, **API v1 prête pour mobile**, **Architecture modulaire**

---

## 📚 Documentation

### 🚀 Pour démarrer rapidement
- **[BACKEND_README.md](./BACKEND_README.md)** - Installation, démarrage, endpoints
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Structure backend complète

### 📱 Pour intégration mobile
- **[API_MOBILE_GUIDE.md](./API_MOBILE_GUIDE.md)** - Exemples React Native/Flutter

### 👨‍💻 Pour développeurs backend
- **[CODING_CONVENTIONS.md](./CODING_CONVENTIONS.md)** - Standards code
- **[DOMAIN_EXAMPLE.md](./DOMAIN_EXAMPLE.md)** - Créer un nouveau domaine

### 🔄 Après refactor
- **[MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)** - Transition ancienne architecture
- **[REFACTOR_SUMMARY.md](./REFACTOR_SUMMARY.md)** - Changements et améliorations

### 📖 Index complet
- **[DOCUMENTATION_INDEX.md](./DOCUMENTATION_INDEX.md)** - Guide navigation docs

---

## 🛠️ Stack technique

### Backend
- **Node.js** + **Express.js**
- **MongoDB** (Mongoose)
- **JWT** pour authentification
- **Helmet** pour sécurité
- **Multer** pour uploads
- **Stripe** pour paiements (escrow)

### Frontend
- **React** + **React Router**
- **Tailwind CSS**
- **Vite**

### Mobile (futur)
- **React Native** ✅ Prêt
- **Flutter** ✅ Prêt

---

## 📦 Features

### ✅ Core
- [x] Authentification (JWT)
- [x] Gestion articles de vêtements
- [x] Système d'échanges
- [x] Messagerie utilisateurs
- [x] Profils utilisateurs

### ✅ Avancé
- [x] Système d'avis & ratings
- [x] Badges fiabilité utilisateurs
- [x] Filtres avancés sur articles
- [x] **Système de matching automatique** (recommandations)
- [x] Paiement escrow (sécurité)
- [x] Tracking d'expédition
- [x] Gestion retours/disputes

---

## 🗂️ Structure projet

```
├── frontend/                    # App React
│   ├── src/
│   │   ├── components/         # Composants réutilisables
│   │   ├── pages/              # Pages principales
│   │   └── index.css           # Styles Tailwind
│   └── package.json
│
├── src/                         # Backend Node.js
│   ├── app.js                  # Express config (modulaire)
│   ├── index.js                # Point d'entrée
│   ├── routes/                 # Routes API par domaine
│   ├── controllers/            # Logique HTTP
│   ├── services/               # Logique métier
│   ├── models/                 # Mongoose schemas
│   ├── middleware/             # Middleware global
│   ├── config/                 # Configuration
│   └── utils/                  # Utilitaires
│
├── ARCHITECTURE.md             # 📐 Structure détaillée
├── BACKEND_README.md           # 📖 Guide backend
├── API_MOBILE_GUIDE.md         # 📱 Intégration mobile
├── CODING_CONVENTIONS.md       # 💻 Standards code
├── DOMAIN_EXAMPLE.md           # 🔨 Tutoriel domaine
├── MIGRATION_GUIDE.md          # 🔄 Transition arch
├── REFACTOR_SUMMARY.md         # ✨ Résumé changements
└── DOCUMENTATION_INDEX.md      # 📚 Index docs
```

---

## 🚀 Démarrage 5 min

### Backend
```bash
cd backend || cd .
npm install
cat .env.example > .env        # Créer .env
npm start                      # PORT 3000
```

### Frontend
```bash
cd frontend
npm install
npm run dev                    # PORT 5173
```

### Test
```bash
curl http://localhost:3000/health
```

---

## 📡 API Endpoints

### Domaines principaux
```
✅ Auth          /api/v1/auth         - Login, signup
✅ Items         /api/v1/items        - Articles (CRUD + matching)
✅ Exchanges     /api/v1/exchanges    - Propositions d'échange
✅ Messages      /api/v1/messages     - Conversations
✅ Users         /api/v1/users        - Profils utilisateurs
✅ Reviews       /api/v1/reviews      - Avis & ratings
✅ Uploads       /api/v1/uploads      - Images
✅ Shipments     /api/v1/shipments    - Tracking envois
✅ Badges        /api/v1/badges       - Badges fiabilité
✅ Health        /health              - Status API
```

**Documentation complète:** [BACKEND_README.md](./BACKEND_README.md)

---

## 🔐 Sécurité

- ✅ JWT + Bearer tokens
- ✅ CORS par environnement (dev/staging/prod)
- ✅ Helmet security headers
- ✅ Rate limiting ready
- ✅ Validation requête
- ✅ Gestion erreurs centralisée

---

## 📱 Mobile-Ready

### Supporté
- React Native (Expo)
- Flutter
- Progressive Web App

### Headers
```http
Authorization: Bearer {token}
X-API-Version: v1
X-Device-ID: {uuid}           # Optionnel
```

### Response
```json
{
  "status": "success",
  "data": {...},
  "timestamp": "2026-02-14T..."
}
```

**Guide complet:** [API_MOBILE_GUIDE.md](./API_MOBILE_GUIDE.md)

---

## 🏗️ Architecture

### Modulaire par domaines
```
API v1
  └─ Items (domaine)
      ├─ routes.js
      ├─ controller.js
      ├─ service.js
      └─ models/
```

### Router Registry Pattern
```javascript
// src/routes/registry.js
(app) => {
  app.use('/api/v1/items', require('../routes/items'));
  app.use('/api/v1/exchanges', require('../routes/exchanges'));
  // ... etc
}
```

### Service Layer
```javascript
// Logique métier séparée (testable, réutilisable)
ItemService.create() → Item.create() → MongoDB
```

**Voir:** [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## 🧪 Tests

```bash
npm test                    # Tous les tests
npm test -- items          # Un domaine
npm test -- --watch       # Watch mode
npm test -- --coverage    # Couverture
```

---

## 📈 En savoir plus

### Premiers pas dev
1. Lire [BACKEND_README.md](./BACKEND_README.md) (5 min)
2. Lire [ARCHITECTURE.md](./ARCHITECTURE.md) (15 min)
3. Lancer `npm start`
4. Consulter [CODING_CONVENTIONS.md](./CODING_CONVENTIONS.md)

### Ajouter une feature
→ [DOMAIN_EXAMPLE.md](./DOMAIN_EXAMPLE.md)

### Mobile integration
→ [API_MOBILE_GUIDE.md](./API_MOBILE_GUIDE.md)

### Après refactor
→ [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)

### Toutes les docs
→ [DOCUMENTATION_INDEX.md](./DOCUMENTATION_INDEX.md)

---

## 🎯 Roadmap

### Phase 1 ✅
- [x] Architecture scalable
- [x] API v1 complète
- [x] Matching automatique
- [x] Mobile-ready

### Phase 2 🚀
- [ ] WebSockets temps réel
- [ ] Push notifications
- [ ] GraphQL endpoint
- [ ] Rate limiting
- [ ] Caching Redis

### Phase 3 📈
- [ ] Microservices
- [ ] Load balancing
- [ ] Database sharding
- [ ] Monitoring avancé

---

## 🤝 Contribution

### Avant de coder
```bash
1. Lire CODING_CONVENTIONS.md
2. Installer hooks: npm run prepare
3. Créer branche: git checkout -b feature/xyz
```

### Pull Request checklist
- [ ] Tests ajoutés
- [ ] Convention respectée
- [ ] Docs mises à jour
- [ ] Pas de console.log
- [ ] Erreurs gérées

---

## 📝 License

MIT

---

## 🚨 Quick Links

**Besoin d'aide?**
- 🔴 Backend ne démarre pas? → [BACKEND_README.md](./BACKEND_README.md#demarrage-rapide)
- 🔴 CORS error? → [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md#erreurs-cors-si-elles-apparaissent)
- 🔴 Format réponse? → [API_MOBILE_GUIDE.md](./API_MOBILE_GUIDE.md#format-erreur-standardisé)
- 🔴 Ajouter endpoint? → [DOMAIN_EXAMPLE.md](./DOMAIN_EXAMPLE.md)

**Lire la doc:** [DOCUMENTATION_INDEX.md](./DOCUMENTATION_INDEX.md) (guide navigation)

---

**Made with ❤️ for sustainable fashion exchange** 🧥✨
