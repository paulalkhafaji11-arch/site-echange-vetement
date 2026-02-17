# Migration Guide: Ancienne → Nouvelle Architecture

**Pour l'équipe:** Guide de transition après le refactor

---

## 🔄 Qu'est-ce qui change?

### Endpoints (pour clients web/mobile)
```
❌ CHANGÉ: /api/v1/badges  →  ✅ /api/v1/badges/:id
❌ CHANGÉ: /api/v1         →  ✅ /api/v1/{domaine}
```

**Important:** Vérifier vos appels frontend/mobile!

### Code backend (pour développeurs)
```
❌ Ancien: import routes individuellement dans app.js
✅ Nouveau: routes enregistrées via registry pattern
```

**Impact:** Aucun, vous pouvez continuer à modifier routes/services existants

---

## 📋 Checklist migration

### Pour Frontend (React)
```javascript
// Vérifier ces endpoints
GET  /api/v1/items
GET  /api/v1/items/:id
POST /api/v1/items
GET  /api/v1/exchanges
POST /api/v1/exchanges
GET  /api/v1/users/:id
GET  /api/v1/messages

// Endpoints CHANGÉS?
GET  /api/v1/badges/stats  → /api/v1/badges?type=stats
GET  /api/v1/badges/:userId → /api/v1/badges?user={userId}
```

### Pour Mobile (React Native/Flutter)
```
✅ Aucun changement aux endpoints
✅ Headers automatiquement supportés
✅ Format réponse unifié (nouveau)
```

### Pour Tests
```
⚠️ Si vous avez des tests API:
   - Vérifier les routes appelées
   - Format réponse peut avoir changé (ajout timestamp)
   - Codes erreur restent les mêmes
```

---

## 📂 Fichiers importants (nouvelle structure)

### À connaître
```
✅ src/app.js                      - Point d'entrée Express (plus court maintenant!)
✅ src/routes/registry.js          - Où enregistrer les routes
✅ src/config/cors.config.js       - CORS par environnement
✅ src/utils/api-response.js       - Format réponses
✅ src/middleware/responseFormatter.js - Middleware standards
```

### À ignorer (pas de changement)
```
✅ src/controllers/                - Idem qu'avant
✅ src/services/                   - Idem qu'avant
✅ src/models/                     - Idem qu'avant
✅ src/middleware/auth.js          - Idem qu'avant
```

---

## 🔧 Modifier une route existante

### Avant (legacy)
```javascript
// src/routes/items.js
router.get('/', itemController.list);

// app.js
app.use('/api/v1/items', itemsRoutes);
```

### Après (nouveau, idem!)
```javascript
// src/routes/items.js - EXACTEMENT PAREIL!
router.get('/', itemController.list);

// src/routes/registry.js
app.use('/api/v1/items', require('../routes/items'));
```

**TL;DR:** Vous continuez à modifier `routes/items.js` comme avant ✅

---

## ➕ Ajouter une nouvelle route

### Avant (legacy)
1. Créer `routes/notifications.js`
2. Importer dans `app.js`
3. Ajouter `app.use('/api/v1/notifications', ...)`
4. Redémarrer serveur

### Après (nouveau)
1. Créer `routes/notifications.js`
2. Ajouter 1 ligne dans `routes/registry.js`:
   ```javascript
   app.use('/api/v1/notifications', require('../routes/notifications'));
   ```
3. Redémarrer serveur

**Avantage:** Route registry = lisible en 2 secondes ✨

---

## 📝 Réponses API

### Format ancien (inconsistent)
```json
{
  "success": true,
  "data": {...}
}

// ou

{
  "error": "Item not found"
}

// ou

{
  "items": [...]
}
```

### Format nouveau (unifié)
```json
{
  "status": "success",
  "data": {...},
  "timestamp": "2026-02-14T10:30:00Z"
}

// ou

{
  "status": "error",
  "code": "ITEM_NOT_FOUND",
  "message": "Article non trouvé",
  "timestamp": "2026-02-14T10:30:00Z"
}
```

### Migration réponses
```javascript
// Dans vos tests/clients:

// ❌ Ancien
if (response.success) { ... }
if (response.error) { ... }

// ✅ Nouveau
if (response.status === 'success') { ... }
if (response.status === 'error') { ... }
```

---

## 🚨 Erreurs CORS (si elles apparaissent)

### Problème
```
CORS error: Access-Control-Allow-Origin not matching
```

### Cause possible
Votre origine n'est pas dans `src/config/cors.config.js`

### Solution
```javascript
// Vérifier NODE_ENV
console.log(process.env.NODE_ENV);  // doit être 'development'

// Ajouter votre origin si besoin
// src/config/cors.config.js
development: {
  origin: [
    'http://localhost:3000',
    'http://localhost:3001',      // ← Ajouter votre port
    // ...
  ]
}
```

---

## 🐛 Erreurs communes après migration

### 1. "Route not found"
```
❌ Vous avez oublié de l'ajouter dans registry.js
✅ Solution: Ajouter dans src/routes/registry.js
```

### 2. "CORS error"
```
❌ Votre origin n'est pas autorisée
✅ Solution: Vérifier src/config/cors.config.js
```

### 3. "res.success is not a function"
```
❌ Vous appelez res.success() sans middleware
✅ Solution: middleware responseFormatter est chargé (vérifié automatiquement)
```

### 4. "POST /api/v1/items 400"
```
❌ Format réponse d'erreur a changé
✅ Vérifier: { status: 'error', code: '...', message: '...' }
```

---

## 📱 Pour clients mobiles

### Nothing changes!
```javascript
// React Native - exactement comme avant
fetch('http://api.com/api/v1/items', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Flutter - exactement comme avant
final response = await http.get(
  Uri.parse('http://api.com/api/v1/items'),
  headers: {
    'Authorization': 'Bearer $token'
  }
);
```

**Bonus:** Maintenant CORS supporte mobile dev servers!

---

## 🆚 Comparaison détaillée

| Feature | Avant | Après | Migration |
|---------|-------|-------|-----------|
| Endpoint format | `/api/v1/...` | `/api/v1/...` | ✅ Aucun changement |
| HTTP methods | GET/POST/DELETE | GET/POST/DELETE | ✅ Aucun changement |
| Auth headers | `Bearer {token}` | `Bearer {token}` | ✅ Aucun changement |
| File structure | Plat | Plat + registry | ⚠️ Code structure, pas API |
| Response format | Inconsistent | Unified | ⚠️ Vérifier parsers clients |
| Error codes | Ad-hoc | Standardized | ⚠️ Vérifier gestion erreurs |
| Ajout route | 3 fichiers modifiés | 1 fichier modifié | ✅ **Mieux!** |

---

## ✅ Vérification post-migration

### Tester endpoints
```bash
# Test health
curl http://localhost:3000/health

# Test items
curl -H "Authorization: Bearer {token}" \
     http://localhost:3000/api/v1/items

# Test error handling
curl -H "Authorization: Bearer invalid" \
     http://localhost:3000/api/v1/items
```

### Vérifier logs
```bash
npm start
# Chercher les logs de connexion MongoDB
# Chercher les logs de routes enregistrées
```

---

## 📞 Support migration

### Questions fréquentes

**Q: Mon endpoint ne fonctionne plus?**  
A: Vérifier dans `src/routes/registry.js` qu'il est enregistré

**Q: Format réponse a changé?**  
A: Oui, nouveau format unifié. Voir section "Format réponses API"

**Q: Comment ajouter un endpoint?**  
A: Voir **DOMAIN_EXAMPLE.md** ou **BACKEND_README.md**

**Q: Ca casse l'app mobile?**  
A: Non, endpoints identiques. Format réponse enrichi (timestamp ajouté)

---

## 🎓 Documentation à lire

**Ordre d'importance:**
1. ✅ Ce fichier (vous êtes ici!)
2. ✅ **BACKEND_README.md** (5 min)
3. ✅ **ARCHITECTURE.md** (15 min) - si vous êtes curieux
4. ✅ **API_MOBILE_GUIDE.md** (20 min) - si vous dev mobile

---

**La migration est complète et backwards-compatible** ✨

Questions? Consultez les docs!
