# 📡 Exemples API - Vetement Exchange

## Table des contenues

1. [Authentication](#authentication)
2. [Users](#users)
3. [Items](#items)
4. [Exchanges](#exchanges)
5. [Messages](#messages)
6. [Transactions](#transactions)
7. [Reviews](#reviews)

---

## Authentication

### Signup
```http
POST /api/v1/auth/signup HTTP/1.1
Host: localhost:5000
Content-Type: application/json

{
  "firstName": "Jean",
  "lastName": "Dupont",
  "email": "jean@example.com",
  "password": "SecurePass123",
  "passwordConfirm": "SecurePass123"
}
```

**Response:**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Utilisateur créé avec succès",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "firstName": "Jean",
      "lastName": "Dupont",
      "email": "jean@example.com",
      "averageRating": 0,
      "totalReviews": 0,
      "itemsCount": 0,
      "exchangesCount": 0,
      "successRate": 0,
      "isVerified": false,
      "createdAt": "2024-01-01T10:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjUwN2YxZjc3YmNmODZjZDc5OTQzOTAxMSIsImlhdCI6MTcwNDExMjAwMH0.signature"
  },
  "timestamp": "2024-01-01T10:00:00.000Z"
}
```

### Login
```http
POST /api/v1/auth/login HTTP/1.1
Host: localhost:5000
Content-Type: application/json

{
  "email": "jean@example.com",
  "password": "SecurePass123"
}
```

### Get Current User
```http
GET /api/v1/auth/me HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Update Current User
```http
PATCH /api/v1/auth/me HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "firstName": "Jean-Pierre",
  "phone": "+33612345678",
  "bio": "Passionné de mode vintage",
  "address": {
    "street": "123 Rue de Paris",
    "city": "Lyon",
    "postalCode": "69000",
    "country": "France"
  }
}
```

### Change Password
```http
POST /api/v1/auth/change-password HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "currentPassword": "SecurePass123",
  "newPassword": "NewSecurePass456"
}
```

---

## Users

### Get User Profile
```http
GET /api/v1/users/507f1f77bcf86cd799439011 HTTP/1.1
Host: localhost:5000
```

### Get User Statistics
```http
GET /api/v1/users/507f1f77bcf86cd799439011/stats HTTP/1.1
Host: localhost:5000
```

**Response:**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Statistiques récupérées avec succès",
  "data": {
    "itemsCount": 5,
    "exchangesCount": 2,
    "averageRating": 4.5,
    "totalReviews": 3,
    "successRate": 100
  }
}
```

### Search Users
```http
GET /api/v1/users/search?q=Jean&page=1&limit=20 HTTP/1.1
Host: localhost:5000
```

### Get Top Rated Users
```http
GET /api/v1/users/top-rated?limit=10 HTTP/1.1
Host: localhost:5000
```

### Deactivate Account
```http
DELETE /api/v1/users/507f1f77bcf86cd799439011 HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Items

### Create Item
```http
POST /api/v1/items HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "title": "T-shirt bleu M",
  "description": "T-shirt en coton bleu, excellent état, porté seulement 2 fois. Marque Lacoste, taille M. Pas de défauts.",
  "price": 15,
  "estimatedValue": 20,
  "category": "tops",
  "condition": "excellent",
  "size": "M",
  "tags": ["coton", "bleu", "casual", "lacoste"],
  "isExchangeable": true
}
```

### Get Item Details
```http
GET /api/v1/items/507f1f77bcf86cd799439011 HTTP/1.1
Host: localhost:5000
```

**Response:**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Article récupéré avec succès",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "T-shirt bleu M",
    "description": "T-shirt en coton bleu...",
    "price": 15,
    "estimatedValue": 20,
    "category": "tops",
    "condition": "excellent",
    "size": "M",
    "images": [],
    "owner": {
      "_id": "507f1f77bcf86cd799439012",
      "firstName": "Jean",
      "lastName": "Dupont",
      "averageRating": 4.5,
      "totalReviews": 3
    },
    "isExchangeable": true,
    "tags": ["coton", "bleu"],
    "viewCount": 5,
    "createdAt": "2024-01-01T10:00:00.000Z"
  }
}
```

### List Items (with filters)
```http
GET /api/v1/items?category=tops&condition=excellent&minPrice=10&maxPrice=50&page=1&limit=20&sortBy=createdAt&sortOrder=desc HTTP/1.1
Host: localhost:5000
```

### Search Items
```http
GET /api/v1/items/search?q=t-shirt&page=1&limit=20 HTTP/1.1
Host: localhost:5000
```

### Update Item
```http
PATCH /api/v1/items/507f1f77bcf86cd799439011 HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "title": "T-shirt bleu M - COMME NEUF",
  "price": 18
}
```

### Delete Item
```http
DELETE /api/v1/items/507f1f77bcf86cd799439011 HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Get User Items
```http
GET /api/v1/items/user/507f1f77bcf86cd799439011?page=1&limit=20 HTTP/1.1
Host: localhost:5000
```

---

## Exchanges

### Create Exchange (Propose)
```http
POST /api/v1/exchanges HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "ownerId": "507f1f77bcf86cd799439013",
  "requestedItemIds": ["507f1f77bcf86cd799439020"],
  "offeredItemIds": ["507f1f77bcf86cd799439021", "507f1f77bcf86cd799439022"],
  "moneyAmount": 0
}
```

**Response:**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Proposition d'échange créée",
  "data": {
    "_id": "507f1f77bcf86cd799439030",
    "requester": {
      "_id": "507f1f77bcf86cd799439011",
      "firstName": "Jean",
      "lastName": "Dupont"
    },
    "owner": {
      "_id": "507f1f77bcf86cd799439013",
      "firstName": "Marie",
      "lastName": "Martin"
    },
    "status": "pending",
    "metadata": {
      "valueComparison": {
        "requestedValue": 25,
        "offeredValue": 35,
        "difference": -10,
        "direction": "owner_pays_requester",
        "suggestedComplement": 10
      }
    },
    "escrow": {
      "status": "none"
    },
    "createdAt": "2024-01-01T10:00:00.000Z"
  }
}
```

### Accept Exchange
```http
POST /api/v1/exchanges/507f1f77bcf86cd799439030/accept HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Create Shipment
```http
POST /api/v1/exchanges/507f1f77bcf86cd799439030/shipment HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "trackingNumber": "FR1234567890"
}
```

### Confirm Receipt
```http
POST /api/v1/exchanges/507f1f77bcf86cd799439030/confirm-receipt HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Open Dispute
```http
POST /api/v1/exchanges/507f1f77bcf86cd799439030/dispute HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "reason": "Article reçu endommagé"
}
```

### Get Exchange Details
```http
GET /api/v1/exchanges/507f1f77bcf86cd799439030 HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### List My Exchanges
```http
GET /api/v1/exchanges?page=1&limit=20&status=completed HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Cancel Exchange
```http
DELETE /api/v1/exchanges/507f1f77bcf86cd799439030 HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Messages

### Send Message
```http
POST /api/v1/messages HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "recipientId": "507f1f77bcf86cd799439013",
  "exchangeId": "507f1f77bcf86cd799439030",
  "content": "Bonjour! Je suis intéressé par votre article. Peut-on discuter du prix?"
}
```

### Get Conversation with User
```http
GET /api/v1/messages/507f1f77bcf86cd799439013?page=1&limit=50 HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Get Exchange Messages
```http
GET /api/v1/exchanges/507f1f77bcf86cd799439030/messages?page=1&limit=50 HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Get My Conversations
```http
GET /api/v1/messages/conversations HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "user": {
        "_id": "507f1f77bcf86cd799439013",
        "firstName": "Marie",
        "lastName": "Martin",
        "averageRating": 4.8
      },
      "lastMessage": "Oui, d'accord!",
      "lastMessageDate": "2024-01-01T10:30:00.000Z",
      "unreadCount": 0
    }
  ]
}
```

### Get Unread Count
```http
GET /api/v1/messages/unread/count HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Mark Message as Read
```http
PATCH /api/v1/messages/507f1f77bcf86cd799439040/read HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Transactions

### Get Transaction
```http
GET /api/v1/transactions/507f1f77bcf86cd799439050 HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### List My Transactions
```http
GET /api/v1/transactions?page=1&limit=20&status=blocked HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Get Transaction Statistics
```http
GET /api/v1/transactions/stats HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalBlocked": 5,
    "totalReleased": 12,
    "totalRefunded": 1,
    "overall": {
      "blockedAmount": 150,
      "releasedAmount": 450,
      "refundedAmount": 25
    }
  }
}
```

### Get Blocked Funds
```http
GET /api/v1/transactions/blocked/funds HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Refund Transaction
```http
POST /api/v1/transactions/507f1f77bcf86cd799439050/refund HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Reviews

### Create Review
```http
POST /api/v1/reviews HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "exchangeId": "507f1f77bcf86cd799439030",
  "rating": 5,
  "comment": "Échange parfait! Produit conforme à la description, très rapide et professionnel.",
  "aspects": {
    "itemCondition": true,
    "communication": true,
    "shipping": true,
    "wouldRecommend": true
  },
  "isAnonymous": false
}
```

### Get User Reviews
```http
GET /api/v1/reviews/user/507f1f77bcf86cd799439011?page=1&limit=20 HTTP/1.1
Host: localhost:5000
```

### Get User Review Statistics
```http
GET /api/v1/reviews/user/507f1f77bcf86cd799439011/stats HTTP/1.1
Host: localhost:5000
```

**Response:**
```json
{
  "success": true,
  "data": {
    "averageRating": 4.8,
    "totalReviews": 12,
    "recommendPercentage": 91.67,
    "distribution": {
      "5": 11,
      "4": 1,
      "3": 0,
      "2": 0,
      "1": 0
    }
  }
}
```

### Get Recent Reviews
```http
GET /api/v1/reviews/recent?limit=10 HTTP/1.1
Host: localhost:5000
```

### Update Review
```http
PATCH /api/v1/reviews/507f1f77bcf86cd799439060 HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "rating": 4,
  "comment": "Très bon échange."
}
```

### Delete Review
```http
DELETE /api/v1/reviews/507f1f77bcf86cd799439060 HTTP/1.1
Host: localhost:5000
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 🚨 Codes d'Erreur Courants

### 400 - Bad Request
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Erreur de validation",
  "errors": [
    {
      "field": "email",
      "message": "Email invalide"
    }
  ]
}
```

### 401 - Unauthorized
```json
{
  "success": false,
  "statusCode": 401,
  "message": "Token invalide ou expiré"
}
```

### 403 - Forbidden
```json
{
  "success": false,
  "statusCode": 403,
  "message": "Non autorisé"
}
```

### 404 - Not Found
```json
{
  "success": false,
  "statusCode": 404,
  "message": "Article non trouvé"
}
```

### 409 - Conflict
```json
{
  "success": false,
  "statusCode": 409,
  "message": "email existe déjà"
}
```

---

**Bon test! 🚀**
