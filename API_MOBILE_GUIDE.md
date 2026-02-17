# API Integration Guide - Mobile & Web

## 📱 Intégration Mobile (React Native / Flutter)

Ce guide explique comment consommer l'API REST depuis une app mobile.

---

## 🔐 Authentification

### 1. Signup
```http
POST /api/v1/auth/signup
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "name": "John Doe",
  "ville": "Paris"
}

Response (201):
{
  "status": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "_id": "user-123",
      "email": "user@example.com",
      "name": "John Doe"
    }
  },
  "timestamp": "2026-02-14T10:30:00Z"
}
```

### 2. Login
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}

Response (200):
{
  "status": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { ... }
  }
}
```

### 3. Refresh Token
```http
POST /api/v1/auth/refresh
Authorization: Bearer {token}

Response (200):
{
  "status": "success",
  "data": {
    "token": "new-token-here"
  }
}
```

### 4. Logout
```http
POST /api/v1/auth/logout
Authorization: Bearer {token}

Response (200):
{
  "status": "success",
  "message": "Logged out successfully"
}
```

---

## 💾 Stockage du token (Mobile)

### React Native (AsyncStorage)
```javascript
import AsyncStorage from '@react-native-async-storage/async-storage';

// Sauvegarder après login
await AsyncStorage.setItem('auth_token', token);

// Récupérer dans chaque requête
const token = await AsyncStorage.getItem('auth_token');
const response = await fetch('/api/v1/items', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Effacer à la déconnexion
await AsyncStorage.removeItem('auth_token');
```

### Flutter (SharedPreferences)
```dart
final prefs = await SharedPreferences.getInstance();

// Sauvegarder
await prefs.setString('auth_token', token);

// Récupérer
final token = prefs.getString('auth_token');

// Headers
final response = await http.get(
  Uri.parse('http://api.example.com/api/v1/items'),
  headers: {
    'Authorization': 'Bearer $token'
  }
);
```

---

## 📡 Headers requis

Toute requête authentifiée doit inclure :

```http
Authorization: Bearer {access_token}
Content-Type: application/json
X-API-Version: v1
X-Device-ID: {unique-device-id}  # Optionnel, pour tracking
X-App-Version: 1.0.0             # Optionnel, pour analytics
```

---

## 📋 Articles (Items)

### Lister les articles
```http
GET /api/v1/items?page=1&limit=20&marque=Zara&taille=M&etat=bon&minPrice=1000&maxPrice=5000
Authorization: Bearer {token}

Query params:
- page: 1 (défaut)
- limit: 20 (max 100)
- marque: Filtre marque
- taille: Filtre taille
- etat: Filtre état (neuf, très_bon, bon, correct)
- minPrice: Prix min en centimes
- maxPrice: Prix max en centimes

Response (200):
{
  "status": "success",
  "data": [
    {
      "_id": "item-123",
      "titre": "Robe d'été",
      "marque": "Zara",
      "taille": "M",
      "etat": "très_bon",
      "prix": 2500,
      "image": "url-to-image.jpg",
      "owner": {
        "_id": "user-456",
        "name": "Marine",
        "avatar": "url"
      },
      "matchScore": 87.5  # Si venant d'un endpoint de matching
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 156,
    "pages": 8,
    "hasMore": true
  }
}
```

### Détail d'un article
```http
GET /api/v1/items/{itemId}
Authorization: Bearer {token}

Response (200):
{
  "status": "success",
  "data": {
    "_id": "item-123",
    "titre": "Robe d'été longue",
    "marque": "Zara",
    "taille": "M",
    "etat": "très_bon",
    "prix": 2500,
    "description": "...",
    "images": ["url1", "url2"],
    "owner": { ... },
    "createdAt": "2026-01-15T10:00:00Z",
    "disponible": true
  }
}
```

### Articles équivalents (Matching)
```http
GET /api/v1/items/{itemId}/matching?limit=6&maxDistance=30
Authorization: Bearer {token}

Query params:
- limit: Nombre de résultats (défaut 6, max 20)
- maxDistance: Écart de prix acceptable % (défaut 30)

Response (200):
{
  "status": "success",
  "data": [
    {
      "_id": "item-456",
      "titre": "Robe similaire",
      "matchScore": 87.5,  # 0-100, score de compatibilité
      ...
    }
  ]
}
```

### Créer un article
```http
POST /api/v1/items
Authorization: Bearer {token}
Content-Type: multipart/form-data

Form data:
- titre: "Robe d'été"
- marque: "Zara"
- taille: "M"
- etat: "très_bon"
- prix: "2500"  # En centimes (25 euros = 2500)
- description: "Très bon état, peu portée"
- images: [File, File, ...]  # Multipart

Response (201):
{
  "status": "success",
  "data": { item object }
}
```

---

## 🤝 Échanges (Exchanges)

### Proposer un échange
```http
POST /api/v1/exchanges
Authorization: Bearer {token}
Content-Type: application/json

{
  "proposerItem": "item-123",  # Mon article
  "targetItem": "item-456",    # Article visé
  "complementValue": 0,        # Supplément si valeurs différentes (en centimes)
  "message": "J'aimerai échanger..."
}

Response (201):
{
  "status": "success",
  "data": {
    "_id": "exchange-789",
    "status": "pending",
    "proposer": { ... },
    "proposerItem": { ... },
    "owner": { ... },
    "targetItem": { ... },
    "createdAt": "2026-02-14T10:30:00Z"
  }
}
```

### Lister mes échanges
```http
GET /api/v1/exchanges?status=pending&type=incoming
Authorization: Bearer {token}

Query params:
- status: pending | accepted | shipped | completed | rejected
- type: outgoing | incoming

Response (200):
{
  "status": "success",
  "data": [ ... ],
  "pagination": { ... }
}
```

### Accepter un échange
```http
PUT /api/v1/exchanges/{exchangeId}
Authorization: Bearer {token}
Content-Type: application/json

{
  "status": "accepted",
  "address": "123 Rue de Paris, 75000 Paris"
}

Response (200):
{
  "status": "success",
  "data": { updated exchange }
}
```

---

## 💬 Messages (Conversations)

### Démarrer une conversation
```http
POST /api/v1/messages/conversations
Authorization: Bearer {token}
Content-Type: application/json

{
  "recipientId": "user-456",
  "initialMessage": "Intéressé par ton article"
}

Response (201):
{
  "status": "success",
  "data": {
    "_id": "conv-123",
    "participants": [ ... ],
    "lastMessage": { ... }
  }
}
```

### Lister conversations
```http
GET /api/v1/messages/conversations?sort=-lastMessageAt
Authorization: Bearer {token}

Response (200):
{
  "status": "success",
  "data": [ ... ]
}
```

### Envoyer un message
```http
POST /api/v1/messages
Authorization: Bearer {token}
Content-Type: application/json

{
  "conversationId": "conv-123",
  "text": "Quand peut-on planifier l'échange?"
}

Response (201):
{
  "status": "success",
  "data": {
    "_id": "msg-456",
    "text": "...",
    "sender": { ... },
    "timestamp": "2026-02-14T10:35:00Z"
  }
}
```

---

## ⭐ Avis & Badges (Reviews)

### Laisser un avis
```http
POST /api/v1/reviews
Authorization: Bearer {token}
Content-Type: application/json

{
  "exchangeId": "exchange-789",
  "rating": 5,           # 1-5
  "comment": "Échange génial!",
  "categories": {        # Optionnel
    "description": 5,
    "communication": 4,
    "packaging": 5
  }
}

Response (201):
{
  "status": "success",
  "data": { review object }
}
```

### Profil utilisateur avec avis
```http
GET /api/v1/users/{userId}
Authorization: Bearer {token}

Response (200):
{
  "status": "success",
  "data": {
    "_id": "user-123",
    "name": "Marine",
    "avatar": "url",
    "rating": {
      "average": 4.8,
      "count": 23
    },
    "badges": [
      {
        "type": "reliable",
        "label": "Utilisateur fiable",
        "earnedAt": "2026-01-15T..."
      }
    ],
    "reviews": [...]
  }
}
```

---

## 🚨 Gestion des erreurs

### Format erreur standardisé
```json
{
  "status": "error",
  "code": "ITEM_NOT_FOUND",
  "message": "Article non trouvé",
  "errors": [              // Optionnel, pour validation
    {
      "field": "prix",
      "type": "minimum",
      "message": "Le prix doit être au moins 100 centimes"
    }
  ],
  "timestamp": "2026-02-14T10:30:00Z"
}
```

### Codes erreur courants

| Code | Status | Cause | Que faire |
|------|--------|--------|-----------|
| `UNAUTHORIZED` | 401 | Token manquant/invalide | Redemander authentification |
| `TOKEN_EXPIRED` | 401 | Session expirée | Appeler `/auth/refresh` |
| `FORBIDDEN` | 403 | Pas de permission | Vérifier droits utilisateur |
| `NOT_FOUND` | 404 | Ressource inexistante | Vérifier l'ID |
| `VALIDATION_ERROR` | 400 | Données invalides | Vérifier les champs requis |
| `INVALID_EXCHANGE_STATUS` | 400 | Statut non autorisé | Vérifier état de l'échange |
| `INTERNAL_ERROR` | 500 | Erreur serveur | Réessayer + contacter support |

---

## ⏱️ Timeouts & Retry

### Recommandations mobile

```javascript
// Timeout par requête: 30 secondes
const fetchWithTimeout = (url, options = {}, timeout = 30000) => {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Timeout')), timeout)
    )
  ]);
};

// Retry avec backoff exponentiel
const fetchWithRetry = async (url, options, maxRetries = 3) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fetchWithTimeout(url, options);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      const delay = Math.pow(2, i) * 1000;  // 1s, 2s, 4s
      await new Promise(r => setTimeout(r, delay));
    }
  }
};
```

---

## 🔄 Offline-First (Bonus)

Pour une meilleure UX mobile, envisager :

1. **Cache local** (AsyncStorage/SQLite)
   - Items listés avant
   - Conversations
   - Profil utilisateur

2. **Queue requêtes**
   - Enregistrer actions offline
   - Syncer à la reconnexion

3. **WebSocket** (futur)
   - Messages temps réel
   - Notifications push

---

## 📞 Support & Documentation

- API Docs: `/api/v1/docs` (Swagger - à implémenter)
- GitHub: [swap-clothes-api](https://github.com/...)
- Email: support@swap-clothes.com
