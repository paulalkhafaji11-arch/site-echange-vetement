# 🚀 Guide de Démarrage Rapide

## Installation et configuration en 5 minutes

### 1. Cloner et installer

```bash
# Entrer dans le dossier backend
cd backend

# Installer les dépendances
npm install
```

### 2. Configurer l'environnement

```bash
# Copier le template
cp .env.example .env

# Éditer .env avec vos paramètres
# (Par défaut, tout fonctionne en local)
```

### 3. Démarrer MongoDB

**Option A: Local avec MongoDB installé**
```bash
mongod
```

**Option B: Utiliser MongoDB Atlas (Cloud)**
Créer un cluster sur https://www.mongodb.com/cloud/atlas et copier la string de connexion dans `.env`:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/vetement-exchange
```

### 4. Lancer le serveur

```bash
# Mode développement (avec reload auto)
npm run dev

# Mode production
npm start
```

**L'API est accessible sur:** `http://localhost:5000/api/v1`

---

## 🧪 Tester l'API

### Health Check
```bash
curl http://localhost:5000/health
```

### 1️⃣ Créer un compte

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

**Réponse (garder le token):**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Utilisateur créé avec succès",
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### 2️⃣ Créer un article

```bash
# Sauvegarder le token
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

curl -X POST http://localhost:5000/api/v1/items \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "T-shirt bleu M",
    "description": "T-shirt en coton bleu, excellent état, porté 2 fois",
    "price": 15,
    "category": "tops",
    "condition": "excellent",
    "size": "M",
    "isExchangeable": true,
    "tags": ["coton", "bleu", "casual"]
  }'
```

### 3️⃣ Lister les articles

```bash
curl http://localhost:5000/api/v1/items
```

### 4️⃣ Proposer un échange

```bash
curl -X POST http://localhost:5000/api/v1/exchanges \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "ownerId": "USER_ID_OF_OTHER_PERSON",
    "requestedItemIds": ["ITEM_ID_1", "ITEM_ID_2"],
    "offeredItemIds": ["YOUR_ITEM_ID"],
    "moneyAmount": 5
  }'
```

---

## 📚 Collection Postman/Insomnia

### Créer une nouvelle collection

1. Ouvrir Postman/Insomnia
2. Créer une nouvelle collection "Vetement Exchange API"
3. Ajouter ces variables (Collection → Variables):
   - `base_url`: `http://localhost:5000`
   - `token`: (laissez vide, sera rempli après login)

### Requêtes à ajouter

**1. POST Signup**
```
POST {{base_url}}/api/v1/auth/signup
Headers: Content-Type: application/json
Body:
{
  "firstName": "Jean",
  "lastName": "Dupont",
  "email": "jean@example.com",
  "password": "SecurePass123",
  "passwordConfirm": "SecurePass123"
}

Test script:
var jsonData = pm.response.json();
pm.environment.set("token", jsonData.data.token);
```

**2. POST Login**
```
POST {{base_url}}/api/v1/auth/login
Headers: Content-Type: application/json
Body:
{
  "email": "jean@example.com",
  "password": "SecurePass123"
}

Test script:
var jsonData = pm.response.json();
pm.environment.set("token", jsonData.data.token);
```

**3. GET My Profile**
```
GET {{base_url}}/api/v1/auth/me
Headers: Authorization: Bearer {{token}}
```

**4. POST Create Item**
```
POST {{base_url}}/api/v1/items
Headers: 
  - Authorization: Bearer {{token}}
  - Content-Type: application/json
Body:
{
  "title": "T-shirt bleu",
  "description": "T-shirt en coton, très bon état",
  "price": 15,
  "category": "tops",
  "condition": "good",
  "size": "M",
  "isExchangeable": true
}

Test script:
var jsonData = pm.response.json();
pm.environment.set("item_id", jsonData.data._id);
```

**5. GET List Items**
```
GET {{base_url}}/api/v1/items?page=1&limit=20
Headers: Content-Type: application/json
```

**6. POST Create Exchange**
```
POST {{base_url}}/api/v1/exchanges
Headers: Authorization: Bearer {{token}}
Body:
{
  "ownerId": "OTHER_USER_ID",
  "requestedItemIds": ["ITEM_ID_A"],
  "offeredItemIds": ["ITEM_ID_B"],
  "moneyAmount": 5
}

Test script:
var jsonData = pm.response.json();
pm.environment.set("exchange_id", jsonData.data._id);
```

**7. POST Accept Exchange**
```
POST {{base_url}}/api/v1/exchanges/{{exchange_id}}/accept
Headers: Authorization: Bearer {{token}}
```

**8. POST Create Shipment**
```
POST {{base_url}}/api/v1/exchanges/{{exchange_id}}/shipment
Headers: Authorization: Bearer {{token}}
Body:
{
  "trackingNumber": "FR123456789"
}
```

**9. POST Confirm Receipt**
```
POST {{base_url}}/api/v1/exchanges/{{exchange_id}}/confirm-receipt
Headers: Authorization: Bearer {{token}}
```

---

## 🔧 Dépannage

### MongoDB ne démarre pas
```bash
# Windows
# MongoDB devrait être en service Windows automatiquement

# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

### Erreur de connexion MongoDB
```bash
# Vérifier que MongoDB écoute
netstat -an | grep 27017

# Ou vérifier le statut
sudo systemctl status mongod
```

### Port 5000 déjà utilisé
```bash
# Changer le port dans .env
PORT=5001

# Ou tuer le processus
# Windows
netstat -ano | findstr 5000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:5000 | xargs kill -9
```

### Erreurs JWT
```bash
# Vérifier que le token est envoyé correctement
Authorization: Bearer <token_entier>

# JWT_SECRET manquant
# Ajouter dans .env:
JWT_SECRET=your_secret_key_min_32_chars
```

### Validation échouée
**Réponse:**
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
→ Vérifier les types et formats des données

---

## 📖 Prochaines étapes

1. **Lire la documentation complète** → [README.md](./README.md)
2. **Comprendre les conventions** → [CODING_CONVENTIONS.md](./CODING_CONVENTIONS.md)
3. **Étudier l'escrow** → [ESCROW_SYSTEM.md](./ESCROW_SYSTEM.md)
4. **Déployer en production** → Voir Deploy Guide (à venir)

---

## 🆘 Besoin d'aide?

```bash
# Voir les logs détaillés
npm run dev

# Activer le debug Mongoose
DEBUG=mongoose:* npm run dev

# Tester les requêtes avec les exemples ci-dessus
```

**API prête à l'emploi! 🎉**
