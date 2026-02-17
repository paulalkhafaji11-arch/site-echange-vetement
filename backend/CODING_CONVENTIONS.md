# Conventions de Code - Vetement Exchange Backend

## 📐 Structure et Organisation

### 1. Nommage

**Variables & Fonctions**
```javascript
// ✓ Bon
const getUserById = (id) => { }
let isActive = true;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// ✗ Mauvais
const getUser = (id) => { }
let active = true;
const maxFileSize = 5 * 1024 * 1024;
```

**Fichiers & Dossiers**
```
✓ userController.js
✓ users.js
✗ UserController.js
✗ users-controller.js
```

**Constantes**
```javascript
const EXCHANGE_STATUS = { }
const MAX_UPLOAD_SIZE = 5242880
const DEFAULT_PAGINATION_LIMIT = 20
```

### 2. Commentaires

```javascript
// ✓ Bon - Bloc de documentationexports.createItem = asyncHandler(async (req, res) => {
  /**
   * Create Item
   * POST /api/v1/items
   * 
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
});

// ✓ Bon - Explication complexe
// We use this specific format because MongoDB doesn't support
// complex transactions across multiple documents without atomic operations
const result = db.collection.updateMany({...});

// ✗ Mauvais - Évident
const name = user.name; // set user name
```

### 3. Gestion d'erreurs

```javascript
// ✓ Bon
if (!user) {
  return sendErrorResponse(res, 404, 'Utilisateur non trouvé');
}

// ✗ Mauvais
if (!user) throw new Error('User not found');
if (!user) res.status(404).send('error');
```

### 4. Async/Await

```javascript
// ✓ Bon
exports.getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  return sendResponse(res, 200, 'Success', user);
});

// ✗ Mauvais
exports.getUser = (req, res) => {
  User.findById(req.params.id).then(user => {
    res.json(user);
  }).catch(err => {
    res.status(500).json(err);
  });
};
```

### 5. Validation

```javascript
// ✓ Bon - Utiliser express-validator
const validateCreateUser = [
  body('email').isEmail(),
  body('password').isLength({ min: 8 }),
  handleValidationErrors
];

// ✗ Mauvais - Validation manuelle répétée
if (!email || !email.includes('@')) { }
```

## 🗂️ Respecter la Séparation des Responsabilités

### Controllers (Logique métier)
```javascript
// ✓ Bon
exports.createExchange = asyncHandler(async (req, res) => {
  // Validation business logic
  // Appel aux modèles
  // Formater réponse
  return sendResponse(res, 201, 'Created', exchange);
});

// ✗ Mauvais
exports.createExchange = asyncHandler(async (req, res) => {
  // Appel direct à la DB
  // Manipulation manuelle des réponses
  res.json(exchange);
});
```

### Models (Structure données)
```javascript
// ✓ Bon
const UserSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true
  }
}, { timestamps: true });

// Logique métier dans pre/post hooks ou méthodes
UserSchema.methods.comparePassword = async (password) => { };

// ✗ Mauvais
// Ajouter des fonctions métier complexes dans le modèle
```

### Middlewares (Cross-cutting concerns)
```javascript
// ✓ Bon - Authentification
exports.authMiddleware = async (req, res, next) => {
  if (!token) return res.status(401).json({...});
  req.user = decoded;
  next();
};

// ✗ Mauvais - Logique métier dans middleware
```

### Routes (Mapping URL)
```javascript
// ✓ Bon - Clair et DRY
router.post('/', authMiddleware, validateCreateItem, itemController.createItem);
router.get('/:id', itemController.getItem);

// ✗ Mauvais - Logique dans les routes
router.post('/', (req, res) => {
  // ... 50 lignes de code
});
```

## 📏 Format du Code

### Indentation
```javascript
// ✓ Bon - 2 espaces
function example() {
  const nested = {
    value: 1
  };
}

// ✗ Mauvais - Mélanger tabs et espaces
function example() {
	const nested = {
  value: 1
	};
}
```

### Longueur de lignes
```javascript
// ✓ Bon - Répartir intelligemment
const longString = 'This is a very long string that would ' +
  'exceed 80 characters if kept on one line';

// ✗ Mauvais - Ligne trop longue
const longString = 'This is a very long string that would exceed 80 characters if kept on one line which makes it hard to read';
```

### Pas de code mort
```javascript
// ✓ Bon - Supprimer le code inutilisé
function getUser(id) {
  return User.findById(id);
}

// ✗ Mauvais - Commentaires de code mort
// function getUser(id) {
//   return User.findOne({ _id: id });
// }
```

## 🔄 Gestion des États et Transitions

### Exchange Status Flow
```javascript
/*
  PENDING → ACCEPTED → SHIPPED → SHIPPED_BY_BOTH → COMPLETED
           ↓
         CANCELLED

  En cas de litige:
  ACCEPTED/SHIPPED/SHIPPED_BY_BOTH → DISPUTE
*/

// ✓ Bon - Valider les transitions
if (exchange.status !== EXCHANGE_STATUS.ACCEPTED) {
  return sendErrorResponse(res, 400, 'Cannot ship before accepting');
}

// ✗ Mauvais - Permettre n'importe quoi
if (req.body.action === 'ship') {
  exchange.status = EXCHANGE_STATUS.BOTH_SHIPPED;
}
```

## 💰 Logique d'Escrow

### Cycle de vie d'une transaction
```
1. PENDING (Création, en attente)
   ↓
2. BLOCKED (Fonds bloqués après acceptation)
   ↓
3. RELEASED ou REFUNDED
   
OU en cas de litige:
   ↓
4. DISPUTED
   ↓
5. REVIEWED puis RELEASED/REFUNDED
```

### Règles strictes
```javascript
// ✓ Bon - Respecter les règles métier
if (exchange.status === EXCHANGE_STATUS.ACCEPTED && !transaction.blockedAt) {
  transaction.status = TRANSACTION_STATUS.BLOCKED;
  transaction.blockedAt = new Date();
}

// ✗ Mauvais - Sauter des étapes
transaction.status = TRANSACTION_STATUS.RELEASED; // Sans être blocked d'abord
```

## 📝 Logging et Debugging

```javascript
// ✓ Bon - Logs structurés
if (process.env.NODE_ENV === 'development') {
  console.error('Exchange Error:', {
    exchangeId: exchange._id,
    status: exchange.status,
    error: error.message
  });
}

// ✗ Mauvais - Logs désorganisés
console.log('error:', e);
console.log(exchange);
```

## 🧪 Tests

```javascript
// ✓ Bon - Tester tous les chemins
describe('exchangeController.createExchange', () => {
  it('should create exchange with valid items', async () => { });
  it('should reject if items not owned', async () => { });
  it('should validate value comparison', async () => { });
});

// ✗ Mauvais - Pas de tests
```

## ⚡ Optimisation

### N+1 Query Problem
```javascript
// ✗ Mauvais
const exchanges = await Exchange.find();
for (let ex of exchanges) {
  const user = await User.findById(ex.requester); // N requêtes !
}

// ✓ Bon
const exchanges = await Exchange.find()
  .populate('requester owner requestedItems');
```

### Select fields
```javascript
// ✓ Bon - Récupérer uniquement ce qui est nécessaire
const getUserProfile = (id) => {
  return User.findById(id).select('firstName lastName email averageRating');
};

// ✗ Mauvais - Récupérer tout
const getUserProfile = (id) => {
  return User.findById(id); // Inclut password, lastLogin, etc.
};
```

## 🔐 Sécurité

```javascript
// ✓ Bon - Ne jamais retourner le password
user.password = undefined;
return sendResponse(res, 200, 'Success', user);

// ✗ Mauvais
return sendResponse(res, 200, 'Success', user); // Password inclus!

// ✓ Bon - Hash les mots de passe
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
});

// ✗ Mauvais
user.password = req.body.password; // Stocker en clair!
```

## 📋 Checklist avant commit

```
[ ] Pas de console.log() sauf en développement
[ ] Pas de code commenté
[ ] Pas de variables inutilisées
[ ] Erreurs gérées avec sendErrorResponse()
[ ] Validation avec express-validator
[ ] Authentification sur routes protégées
[ ] Tests ajoutés pour nouvelles features
[ ] README updated si nouvelles endpoints
[ ] Commits atomiques avec messages clairs
[ ] Pas de secrets en dur (utiliser .env)
```

## 📚 Ressources

- Mongoose: https://mongoosejs.com
- Express: https://expressjs.com
- JWT: https://jwt.io
- Bcrypt: https://github.com/kelektiv/node.bcrypt.js
- Express Validator: https://express-validator.github.io

---

**Respecter ces conventions garantit un code cohérent, maintenable et facile à scaler!**
