# 🚀 Server.js - Refactorisation Complète

## 📊 Structure du Nouveau Code

### 1️⃣ **Chargement des Variables d'Environnement**
```javascript
// PREMIER - avant toute autre import
require('dotenv').config();

const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
```
✅ dotenv chargé UNE FOIS au début  
✅ Tous les process.env sont disponibles ensuite

---

### 2️⃣ **Configuration Centralisée**
```javascript
const config = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/vetement-exchange',
  APP_NAME: process.env.APP_NAME || 'Vetement Exchange API',
};
```
✅ Toute la configuration au même endroit  
✅ Fallbacks appropriés pour dev/test  
✅ Facile à lire et maintenir

---

### 3️⃣ **Utilitaires de Logging**
```javascript
const logger = {
  section: (title) => { /* ... */ },
  info: (message, details) => { /* ... */ },
  success: (message, details) => { /* ... */ },
  error: (message, details) => { /* ... */ },
  warning: (message, details) => { /* ... */ },
};
```
✅ Logs cohérentes et formatées  
✅ Réutilisables partout  
✅ Messages clairs avec emojis

**Exemple:**
```javascript
logger.success('MongoDB connection established');
logger.error('Port already in use', '5000');
```

---

### 4️⃣ **Validation de l'Environnement**
```javascript
const validateEnvironment = () => {
  // Vérifie les variables requises
  // Affiche les warnings pour dev
  // Exit si erreurs en prod
};
```

**Applet depuis:**
```
✅ Validate environment
✅ Check MongoDB_URI (production only)
✅ Check JWT_SECRET (production only)
```

---

### 5️⃣ **Connexion MongoDB**
```javascript
const initializeDatabase = async () => {
  try {
    logger.info('Connecting to MongoDB...');
    await connectDB();
    logger.success('MongoDB connection established');
    
    if (mongoose.connection.readyState === 1) {
      logger.success('Connection state verified (ready)');
    }
    return true;
  } catch (error) {
    // Gestion d'erreurs détaillées avec hints
    return false;
  }
};
```

✅ Connexion async/await  
✅ Vérification de l'état  
✅ Erreurs avec solutions  

**Gère:**
- ECONNREFUSED → MongoDB pas lancé
- ENOTFOUND → URI invalide  
- Authentication errors → Credentials wrong

---

### 6️⃣ **Démarrage du Serveur Express**
```javascript
const startExpressServer = () => {
  return new Promise((resolve) => {
    server = app.listen(config.PORT, () => {
      // Affiche banner de démarrage
      // Logs clairs
      resolve();
    });
    
    server.on('error', handleServerError);
  });
};
```

✅ Retourne une Promise  
✅ Permet de gérer les erreurs  
✅ Banner d'accueil professionnel  

---

### 7️⃣ **Shutdown Gracieux**
```javascript
const gracefulShutdown = async (signal) => {
  // Prévient les shutdowns dupliqués
  if (isShuttingDown) return;
  isShuttingDown = true;
  
  try {
    // 1. Ferme le serveur Express
    // 2. Ferme la connexion MongoDB
    // 3. Logs de succès
    process.exit(0);
  } catch (error) {
    logger.error('Error during shutdown');
    process.exit(1);
  }
};
```

**Timeout:** 10 secondes (force exit après)

**Gère ces signaux:**
- SIGTERM (kill normal)
- SIGINT (Ctrl+C)
- Uncaught exceptions
- Unhandled promise rejections

---

### 8️⃣ **Event Listeners Process**
```javascript
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', error.message);
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', String(reason));
  gracefulShutdown('UNHANDLED_REJECTION');
});

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
```

✅ Aucune erreur non capturée  
✅ Shutdown gracieux automatique  
✅ Logs de tous les problèmes

---

### 9️⃣ **Bootstrap Function**
```javascript
const bootstrap = async () => {
  try {
    // Step 1: Validate environment
    validateEnvironment();
    
    // Step 2: Connect to database
    const dbConnected = await initializeDatabase();
    if (!dbConnected) process.exit(1);
    
    // Step 3: Start Express server
    await startExpressServer();
    
    // Step 4: Log success
    logger.success('Application started successfully');
  } catch (error) {
    logger.error('Bootstrap failed', error.message);
    process.exit(1);
  }
};

bootstrap();
```

✅ Démarrage coordonné  
✅ Ordre correct (config → DB → Express)  
✅ Exit proprement en cas d'erreur

---

## 🔄 Flux d'Exécution

```
$ npm run dev
    ↓
server.js démarre
    ↓ (Line 1)
require('dotenv').config()  ← Variables chargées
    ↓
bootstrap() appelé
    ↓
Step 1: validateEnvironment()
    • Vérifie config ✅
    • Affiche logs ℹ️
    ↓
Step 2: initializeDatabase()
    • Connecte MongoDB ✅
    • Vérifie état ✅
    ↓
Step 3: startExpressServer()
    • Lance Express ✅
    • Logs banner 🎉
    ↓
Step 4: Waiting for requests ✨
    ↓
[Serveur en écoute sur PORT]
```

---

## 🛑 Flux Shutdown

```
$ Ctrl+C (SIGINT)
    ↓
process.on('SIGINT') triggered
    ↓
gracefulShutdown('SIGINT') appelé
    ↓
isShuttingDown = true (prévient duplication)
    ↓
Ferme Express server
    ↓
Ferme MongoDB connection
    ↓
process.exit(0) ✅

[Si timeout > 10s]
    ↓
process.exit(1) ❌
```

---

## 📊 Avantages de Cette Architecture

### ✅ Organisation
- Code séparé par responsabilité
- Fonction pour chaque étape
- Facile à tester et modifier

### ✅ Sécurité
- Validation env stricte (prod)
- Gestions d'erreurs complètes
- Aucun crash silencieux

### ✅ Maintenabilité
- Logger réutilisable
- Config centralisée
- Logs clairs et structurés

### ✅ Debugging
- Messages d'erreur détaillés
- Solutions proposées automatiquement
- Stack traces complets

### ✅ Production-Ready
- Graceful shutdown
- Event listeners complets
- Timeouts appropriés

---

## 🧪 Test du Serveur

### Vérifier l'ordre de démarrage
```bash
npm run dev
```

Doit afficher:
```
══════════════════════════════════════════════════════════════
  Validating Environment Configuration
══════════════════════════════════════════════════════════════
ℹ️  Environment: DEVELOPMENT
ℹ️  Port: 5000
ℹ️  MongoDB: mongodb://localhost:27017/vetement-exchange

══════════════════════════════════════════════════════════════
  Initializing MongoDB Connection
══════════════════════════════════════════════════════════════
ℹ️  Connecting to MongoDB...
✅ MongoDB connection established
✅ Connection state verified (ready)

══════════════════════════════════════════════════════════════
  Starting Express Server
══════════════════════════════════════════════════════════════

╔══════════════════════════════════════════════════════════╗
║                                                          ║
║  🎉  Vetement Exchange API                              ║
║                                                          ║
║  Status:       ✅ ONLINE                                ║
║  Environment:  DEVELOPMENT                              ║
║  Port:         5000                                     ║
║                                                          ║
║  API URLs:                                              ║
║    • Public API: http://localhost:5000/api/v1           ║
║    • Health:     http://localhost:5000/health           ║
║                                                          ║
║  ✨ Ready to accept requests                            ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝

✅ Express server is listening
ℹ️  API prefix /api/v1

══════════════════════════════════════════════════════════════
  Server Ready
══════════════════════════════════════════════════════════════
✅ Application started successfully
ℹ️  Waiting for requests...
```

---

## 🐛 Exemple d'Erreur MongoDB

Si MongoDB n'est pas lancé:
```
❌ MongoDB connection failed
   Error: connect ECONNREFUSED 127.0.0.1:27017

Solutions:
  • Start MongoDB: mongod
  • Use Docker: docker run -d -p 27017:27017 mongo
  • Use MongoDB Atlas: Update MONGODB_URI in .env
```

---

## 📝 Résumé des Améliorations

| Aspect | Avant | Après |
|--------|-------|-------|
| **dotenv** | Appelé 2 fois (app+server) | Appelé 1 fois (server uniquement) |
| **Configuration** | Variables dispersées | Config object centralisé |
| **Logging** | Logs inline basiques | Logger utility réutilisable |
| **Validation** | Aucune | validateEnvironment() |
| **Err MongoDB** | Messages génériques | Messages avec solutions |
| **Shutdown** | Simple | Gracieux avec timeouts |
| **Structure** | Mélangée | Bien organisée par section |
| **Maintenabilité** | Difficile | Facile |

---

## ✨ Votre Server.js est Maintenant Production-Ready! 🎯
