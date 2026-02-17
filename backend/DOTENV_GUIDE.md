# 📌 Configuration dotenv - Guide Complet

## 🎯 LaRègle d'Or

**APPELER `require('dotenv').config()` UNE SEULE FOIS** au premier point d'entrée, AVANT tout autre `require()`.

---

## ✅ STRUCTURE CORRECTE

### 1️⃣ **Point d'Entrée: server.js** ← SEUL endroit!

```javascript
// backend/server.js - LIGNE 1
require('dotenv').config();  ✅ PREMIER chose importée

// Ensuite...
const app = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const mongoose = require('mongoose');

const PORT = process.env.PORT || 5000;           // ✅ process.env disponible
const NODE_ENV = process.env.NODE_ENV || 'dev';  // ✅ process.env disponible
// ... reste du code
```

**Pourquoi ici?**
- C'est le fichier lancé avec `node server.js` ou `npm run dev`
- Les variables sont chargées AVANT tous les autres modules
- Tous les modules héritent automatiquement de process.env

---

### 2️⃣ **Modules Importés: app.js** ← NE PAS appeler dotenv ici

```javascript
// backend/app.js - LIGNE 1
// ❌ NE PAS faire: require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const { connectDB } = require('./config/db');
// ... reste du code
```

**Pourquoi pas ici?**
- app.js n'est pas le point d'entrée
- server.js aura déjà chargé dotenv
- Appeler deux fois = redondant (parfois ça crée des problèmes)

---

### 3️⃣ **Modules Config: config/db.js** ← NE PAS appeler dotenv

```javascript
// backend/config/db.js - LIGNE 1
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/vetement-exchange';
    // ✅ process.env fonctionne car chargé depuis server.js
```

**Pourquoi pas ici?**
- Ce n'est pas un point d'entrée
- Utilisateur seulement process.env (déjà chargé par server.js)

---

## 📊 Flux de Chargement

```
$ node server.js    ← Commande
    ↓
server.js démarre
    ↓ (LIGNE 1)
require('dotenv').config()  ← Variables chargées (une seule fois!)
    ↓
const app = require('./app')  ← Import app.js
    ↓ (app.js) 
const { connectDB } = require('./config/db')  ← Import modules
    ↓
// ...ensuite process.env est disponible PARTOUT
```

---

## 🆘 Cas Courants

### Cas A: index.js comme point d'entrée

Si tu utilises `index.js` au lieu de `server.js`:
```javascript
// backend/index.js - LIGNE 1
require('dotenv').config();  ← Mettre ICI

const server = require('./server');
// ...
```

### Cas B: Tester avec Jest

```javascript
// backend/jest.config.js
module.exports = {
  setupFilesAfterEnv: ['<rootDir>/jest-setup.js']
};

// backend/jest-setup.js
require('dotenv').config({ path: '.env.test' });
```

### Cas C: Worker en Arrière-Plan

```javascript
// backend/workers/email-worker.js
require('dotenv').config();  ← Mettre ici aussi (c'est un nouveau entry point)

const worker = async () => {
  // ...
};
```

---

## ✅ Checklist Dotenv

- [ ] `require('dotenv').config()` est à la **ligne 1** de `server.js`
- [ ] `require('dotenv').config()` est **RETIRÉ** de `app.js`
- [ ] `require('dotenv').config()` est **RETIRÉ** de `config/db.js`
- [ ] `.env` existe dans le dossier backend
- [ ] `MONGODB_URI` est défini dans `.env`
- [ ] `JWT_SECRET` est défini dans `.env`
- [ ] `.env` n'est **PAS** dans git (voir `.gitignore`)
- [ ] `.env.example` existe pour montrer les variables requises

---

## 🧪 Vérifier que dotenv fonctionne

```bash
# Teste que les variables sont bien chargées:
cd backend
node -e "require('dotenv').config(); console.log('PORT:', process.env.PORT, 'MONGODB:', process.env.MONGODB_URI)"
```

Doit afficher:
```
PORT: 5000
MONGODB: mongodb://localhost:27017/vetement-exchange
```

---

## 🐛 Troubleshooting

| Problème | Cause | Solution |
|----------|-------|----------|
| `process.env.MONGODB_URI` est undefined | dotenv pas chargé | Vérifier que `require('dotenv').config()` est ligne 1 de server.js |
| `process.env.JWT_SECRET` est undefined | `.env` manquant | Créer `.env` depuis `.env.example` |
| Variables d'une autre exécution | Appel multiple dotenv | Retirer les appels dupliqués |
| Changements .env pas pris en compte | Nodemon pas redémarré | Kill et relancer `npm run dev` |

---

## 📝 État Actuel (APRÈS correction)

### ✅ server.js
```javascript
Line 1: require('dotenv').config();  ✅ CORRECT
Line 2: const app = require('./app');
```

### ✅ app.js  
```javascript
Line 1: const express = require('express');  ✅ CORRECT (dotenv retiré)
```

### ✅ config/db.js
```javascript
Line 1: const mongoose = require('mongoose');  ✅ CORRECT
```

---

## 🎯 Résumé

```javascript
// ✅ À FAIRE - server.js SEULE fois
require('dotenv').config();

// ❌ À NE PAS FAIRE - partout ailleurs
require('dotenv').config();
```

**Votre configuration est maintenant optimale!** ✨
