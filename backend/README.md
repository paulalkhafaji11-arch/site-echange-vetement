# Vetement Exchange Backend API

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Node.js](https://img.shields.io/badge/node-%3E%3D14.0.0-green)
![License](https://img.shields.io/badge/license-MIT-blue)

Une API backend RESTful complète, structurée et scalable pour une marketplace d'échange de vêtements concurrente de Vinted.

## 📋 Table des matières

- [Caractéristiques](#caractéristiques)
- [Architecture](#architecture)
- [Installation](#installation)
- [Configuration](#configuration)
- [Démarrage](#démarrage)
- [API Endpoints](#api-endpoints)
- [Authentification](#authentification)
- [Modèles de données](#modèles-de-données)
- [Gestion des erreurs](#gestion-des-erreurs)
- [Scalabilité](#scalabilité)

## ✨ Caractéristiques

### 1. Authentification & Sécurité
✅ Inscription et connexion avec JWT
✅ Hash sécurisé des mots de passe avec bcrypt
✅ Middleware d'authentification
✅ Gestion des tokens avec expiration configurable

### 2. Gestion des Vêtements
✅ CRUD complet pour les articles
✅ Upload d'images (jusqu'à 5 par article)
✅ Validation stricte des données
✅ Stock et état des articles
✅ Recherche et filtrage avancés

### 3. Système d'Échange
✅ Proposition d'échange avec plusieurs articles
✅ Complément d'argent automatique (avec calcul intelligent du seuil)
✅ États d'échange: pending, accepted, both_shipped, completed, cancelled, dispute
✅ Seuil dynamique: `max(5€, 10% de la valeur la plus basse)`

### 4. Escrow (Transaction Sécurisée)
✅ Blocage des fonds lors de l'acceptation
✅ Déblocage automatique et manuel
✅ Gestion des litiges
✅ Système de transaction complète

### 5. Livraison
✅ Numéro de suivi obligatoire
✅ Double confirmation d'expédition
✅ Double confirmation de réception
✅ Statut de livraison en temps réel

### 6. Messagerie Privée
✅ Messages entre utilisateurs
✅ Statut read/unread
✅ Conversation liée à l'échange
✅ Historique complet

### 7. Système d'Avis
✅ Note sur 5 étoiles
✅ Commentaires texte
✅ Aspects d'évaluation
✅ Moyenne automatique par utilisateur

### 8. API Versionnée
✅ Endpoints sous `/api/v1/`
✅ Structure claire et maintenable
✅ Prêt pour les versions futures

## 🏗️ Architecture

```
backend/
├── server.js                 # Point d'entrée principal
├── app.js                    # Configuration Express
├── package.json              # Dépendances
├── .env.example              # Variables d'environnement
│
├── config/
│   ├── db.js                 # Connexion MongoDB
│   └── constants.js          # Constantes globales
│
├── models/                   # Schémas Mongoose
│   ├── User.js
│   ├── Item.js
│   ├── Exchange.js
│   ├── Message.js
│   ├── Transaction.js
│   └── Review.js
│
├── controllers/              # Logique métier
│   ├── authController.js
│   ├── userController.js
│   ├── itemController.js
│   ├── exchangeController.js
│   ├── messageController.js
│   ├── transactionController.js
│   └── reviewController.js
│
├── routes/                   # Endpoints
│   ├── auth.js
│   ├── users.js
│   ├── items.js
│   ├── exchanges.js
│   ├── messages.js
│   ├── transactions.js
│   └── reviews.js
│
├── middlewares/              # Middleware Express
│   ├── auth.js               # JWT & autorisation
│   ├── errorHandler.js       # Gestion erreurs
│   └── validate.js           # Validation requêtes
│
├── utils/                    # Utilitaires
│   ├── AppError.js           # Classe d'erreur
│   ├── jwt.js                # JWT helpers
│   ├── fileHandler.js        # Gestion fichiers
│   └── response.js           # Format réponse API
│
├── uploads/
│   └── items/                # Images uploadées
│
└── .env.example              # Template env
```

## 🚀 Installation

### Prérequis
- Node.js >= 14.0.0
- npm >= 6.0.0
- MongoDB local ou Atlas

### Étapes

1. **Clone the repository**
```bash
git clone <repo-url>
cd backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Setup environment variables**
```bash
cp .env.example .env
```

4. **Edit .env file**
```env
MONGODB_URI=mongodb://localhost:27017/vetement-exchange
NODE_ENV=development
JWT_SECRET=your_jwt_secret_key_change_in_production
PORT=5000
CORS_ORIGIN=http://localhost:3000
```

## ⚙️ Configuration

### Variables d'environnement (.env)

```env
# Database
MONGODB_URI=mongodb://localhost:27017/vetement-exchange
NODE_ENV=development

# JWT
JWT_SECRET=your_jwt_secret_key_change_in_production
JWT_EXPIRE=7d

# Server
PORT=5000
APP_NAME=Vetement Exchange API

# File Upload
MAX_FILE_SIZE=5242880  # 5MB en bytes
UPLOAD_PATH=./uploads/items

# Security
BCRYPT_ROUNDS=10

# CORS
CORS_ORIGIN=http://localhost:3000
```

### Connexion MongoDB

**Local (Development)**
```bash
# Démarrer MongoDB
mongod
```

**Atlas (Production)**
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/vetement-exchange
```

## 🔥 Démarrage

### Development (avec redémarrage auto)
```bash
npm run dev
```

### Production
```bash
npm start
```

### Tests
```bash
npm test
```

### Lint
```bash
npm run lint
npm run lint:fix
```

**Accès API:**
- API: `http://localhost:5000/api/v1`
- Health: `http://localhost:5000/health`

## 📡 API Endpoints

Tous les endpoints retournent JSON avec le format:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Description",
  "data": {},
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Authentication (`/api/v1/auth`)

| Méthode | URL | Auth | Description |
|---------|-----|------|------------|
| POST | `/signup` | ❌ | Créer un compte |
| POST | `/login` | ❌ | Se connecter |
| GET | `/me` | ✅ | Récupérer mon profil |
| PATCH | `/me` | ✅ | Mettre à jour mon profil |
| POST | `/change-password` | ✅ | Changer mot de passe |
| POST | `/logout` | ✅ | Déconnexion |

### Users (`/api/v1/users`)

| Méthode | URL | Auth | Description |
|---------|-----|------|------------|
| GET | `/:id` | ❌ | Récupérer profil |
| GET | `/:id/stats` | ❌ | Statistiques utilisateur |
| GET | `/search?q=...` | ❌ | Chercher utilisateurs |
| GET | `/top-rated` | ❌ | Top utilisateurs |
| PATCH | `/:id` | ✅ | Mettre à jour profil |
| DELETE | `/:id` | ✅ | Désactiver compte |

### Items (`/api/v1/items`)

| Méthode | URL | Auth | Description |
|---------|-----|------|------------|
| GET | `/` | ❌ | Lister articles |
| GET | `/search?q=...` | ❌ | Chercher articles |
| GET | `/:id` | ❌ | Détails article |
| GET | `/user/:userId` | ❌ | Articles d'un user |
| POST | `/` | ✅ | Créer article |
| PATCH | `/:id` | ✅ | Modifier article |
| DELETE | `/:id` | ✅ | Supprimer article |

### Exchanges (`/api/v1/exchanges`)

| Méthode | URL | Auth | Description |
|---------|-----|------|------------|
| POST | `/` | ✅ | Proposer échange |
| GET | `/` | ✅ | Mes échanges |
| GET | `/:id` | ✅ | Détails échange |
| POST | `/:id/accept` | ✅ | Accepter échange |
| POST | `/:id/shipment` | ✅ | Expédier colis |
| POST | `/:id/confirm-receipt` | ✅ | Confirmer réception |
| POST | `/:id/dispute` | ✅ | Ouvrir litige |
| DELETE | `/:id` | ✅ | Annuler échange |

### Messages (`/api/v1/messages`)

| Méthode | URL | Auth | Description |
|---------|-----|------|------------|
| POST | `/` | ✅ | Envoyer message |
| GET | `/conversations` | ✅ | Mes conversations |
| GET | `/:userId` | ✅ | Conversation avec user |
| GET | `/unread/count` | ✅ | Nombre non lus |
| PATCH | `/:id/read` | ✅ | Marquer comme lu |
| DELETE | `/:id` | ✅ | Supprimer message |

### Transactions (`/api/v1/transactions`)

| Méthode | URL | Auth | Description |
|---------|-----|------|------------|
| GET | `/` | ✅ | Mes transactions |
| GET | `/stats` | ✅ | Statistiques |
| GET | `/blocked/funds` | ✅ | Fonds bloqués |
| GET | `/:id` | ✅ | Détails transaction |
| POST | `/` | ✅ | Créer payment |
| POST | `/:id/confirm` | ✅ | Confirmer paiement |
| POST | `/:id/refund` | ✅ | Rembourser |

### Reviews (`/api/v1/reviews`)

| Méthode | URL | Auth | Description |
|---------|-----|------|------------|
| GET | `/recent` | ❌ | Avis récents |
| GET | `/user/:userId` | ❌ | Avis d'un user |
| GET | `/user/:userId/stats` | ❌ | Stats avis |
| POST | `/` | ✅ | Créer avis |
| PATCH | `/:id` | ✅ | Modifier avis |
| DELETE | `/:id` | ✅ | Supprimer avis |

## 🔐 Authentification

### Bearer Token
Tous les endpoints protégés (✅) nécessitent le header:
```
Authorization: Bearer <jwt_token>
```

### Exemple Signup
```bash
curl -X POST http://localhost:5000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Jean",
    "lastName": "Dupont",
    "email": "jean@example.com",
    "password": "SecurePass123",
    "passwordConfirm": "SecurePass123"
  }'
```

**Réponse:**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Utilisateur créé avec succès",
  "data": {
    "user": {
      "_id": "...",
      "firstName": "Jean",
      "lastName": "Dupont",
      "email": "jean@example.com",
      "averageRating": 0,
      "totalReviews": 0
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Exemple Login
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "jean@example.com",
    "password": "SecurePass123"
  }'
```

## 📊 Modèles de données

### User
```javascript
{
  _id: ObjectId,
  firstName: String,
  lastName: String,
  email: String (unique),
  password: String (hashed),
  phone: String,
  profileImage: String,
  bio: String,
  address: {
    street: String,
    city: String,
    postalCode: String,
    country: String
  },
  averageRating: Number (0-5),
  totalReviews: Number,
  itemsCount: Number,
  exchangesCount: Number,
  successRate: Number (%),
  isVerified: Boolean,
  isActive: Boolean,
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Item
```javascript
{
  _id: ObjectId,
  title: String,
  description: String,
  price: Number,
  estimatedValue: Number,
  category: String (enum),
  condition: String (excellent|good|fair|poor),
  size: String (XS-XXL|oneSize),
  images: [String],
  owner: ObjectId (ref: User),
  isExchangeable: Boolean,
  tags: [String],
  isActive: Boolean,
  isSold: Boolean,
  viewCount: Number,
  favoriteCount: Number,
  createdAt: Date,
  updatedAt: Date
}
```

### Exchange
```javascript
{
  _id: ObjectId,
  requester: ObjectId (ref: User),
  owner: ObjectId (ref: User),
  requestedItems: [ObjectId],
  offeredItems: [ObjectId],
  moneyAmount: Number,
  moneyPaidBy: String (requester|owner|none),
  metadata: {
    valueComparison: {
      requestedValue: Number,
      offeredValue: Number,
      difference: Number,
      direction: String,
      suggestedComplement: Number
    }
  },
  status: String (enum),
  shippingBy: {
    requester: { trackingNumber, deliveredAt, confirmed },
    owner: { trackingNumber, deliveredAt, confirmed }
  },
  escrow: {
    status: String (none|blocked|disputed|released|refunded),
    blockedAmount: Number,
    blockedAt: Date,
    disputedAt: Date,
    autoReleaseAt: Date
  },
  dispute: {
    opened: Boolean,
    openedBy: ObjectId,
    openedAt: Date,
    reason: String,
    status: String (open|resolved|rejected),
    resolution: String
  },
  statusHistory: [{ status, changedAt, changedBy }],
  logs: [{ action, description, actor, timestamp, data }],
  cancelledAt: Date,
  completedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Message
```javascript
{
  _id: ObjectId,
  sender: ObjectId (ref: User),
  recipient: ObjectId (ref: User),
  exchange: ObjectId (ref: Exchange),
  content: String,
  isRead: Boolean,
  readAt: Date,
  attachments: [String],
  createdAt: Date,
  updatedAt: Date
}
```

### Transaction
```javascript
{
  _id: ObjectId,
  exchange: ObjectId (ref: Exchange),
  payer: ObjectId (ref: User),
  payee: ObjectId (ref: User),
  amount: Number,
  status: String (enum),
  paymentMethod: String (escrow|stripe|paypal|bank_transfer),
  blockedAt: Date,
  releasedAt: Date,
  refundedAt: Date,
  note: String,
  metadata: {
    transactionId: String,
    receiptUrl: String
  },
  createdAt: Date,
  updatedAt: Date
}
```

### Review
```javascript
{
  _id: ObjectId,
  exchange: ObjectId (ref: Exchange),
  reviewer: ObjectId (ref: User),
  reviewee: ObjectId (ref: User),
  rating: Number (1-5),
  comment: String,
  aspects: {
    itemCondition: Boolean,
    communication: Boolean,
    shipping: Boolean,
    wouldRecommend: Boolean
  },
  isAnonymous: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

## ⚠️ Gestion des erreurs

### Format d'erreur standard
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Erreur de validation",
  "errorCode": "VALIDATION_ERROR",
  "errors": [
    {
      "field": "email",
      "message": "Email invalide"
    }
  ],
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Codes HTTP courants
- `200` - OK
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict (duplicate)
- `500` - Internal Server Error

### Codes d'erreur métier
- `VALIDATION_ERROR` - Erreur de validation
- `UNAUTHORIZED` - Non authentifié
- `FORBIDDEN` - Non autorisé
- `NOT_FOUND` - Resource non trouvée
- `DUPLICATE_ENTRY` - Entrée dupliquée
- `INVALID_TOKEN` - Token invalide
- `EXPIRED_TOKEN` - Token expiré

## 📈 Scalabilité

### Architecture prête pour 10 000+ utilisateurs

#### Indexing
Tous les modèles ont des indexes sur:
- Requêtes fréquentes (email, userId, createdAt)
- Tri courant (createdAt, rating)
- Recherche texte (title, description, tags)

#### Performance
- Pagination par défaut (20 items)
- Projection de champs (`select()`)
- Eager loading populé (`populate()`)
- Caching à implémenter (Redis)

#### Sécurité
- JWT avec expiration
- CORS configuré
- Password hashing bcrypt
- Input validation express-validator
- Error handling global

#### Monitoring
- Logger avec morgan
- Stack traces en développement
- Graceful shutdown

#### Améliorations futures
```
- Redis caching
- Rate limiting
- Webhook system
- File CDN
- Database sharding
- API Gateway
- Load balancing
```

## 📚 API Testing (Postman/Insomnia)

### Importer la collection
1. Créer une nouvelle collection
2. Configurer variables:
   - `base_url`: http://localhost:5000
   - `api_v1`: /api/v1
   - `token`: [après login]

### Test d'intégration complet
```
1. POST /signup → récupérer token
2. POST /items → créer article
3. GET /items → lister
4. POST /exchanges → proposer échange
5. POST /exchanges/:id/accept → accepter
6. POST /exchanges/:id/shipment → expédier
7. POST /exchanges/:id/confirm-receipt → confirmer
```

## 🤝 Contribution

Les contributions sont bienvenues ! Respectez:
- Conventions de code
- Tests pour les nouvelles features
- Commits atomiques avec messages clairs

## 📄 License

MIT

---

**Créé avec ❤️ pour une marketplace d'échange de vêtements moderne**
