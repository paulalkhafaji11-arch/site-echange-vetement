# Système de Badges — Architecture

## Vue d'ensemble

Le système de badges renforce la confiance en récompensant les utilisateurs honnêtes et actifs. Les badges sont attribués automatiquement en fonction de **critères verifiables** (échanges complétés, notes, etc.).

## Types de badges

### 1. **Utilisateur vérifié** (`VERIFIED`)
- **Critère** : Email validé + profil complété (nom présent)
- **Quand** : Automatiquement au moment du sign-up + validation email
- **Durée** : Permanent

### 2. **10 échanges réussis** (`TEN_EXCHANGES`)
- **Critère** : Au moins 10 échanges avec `status === 'completed'`
- **Quand** : Contrôlé après chaque échange complété via `badgeService.checkAndAwardBadges(userId)`
- **Durée** : Permanent

### 3. **5 étoiles** (`FIVE_STARS`)
- **Critère** : `rating.average === 5.0` après au moins 10 avis (reviews)
- **Quand** : Contrôlé après chaque nouveau review via `badgeService.checkAndAwardBadges(userId)`
- **Durée** : Peut être perdu si moyenne descend en-dessous de 5.0 (optionnel : implémenter révocation)

### 4. **Top échangeur du mois** (`TOP_TRADER`)
- **Critère** : Utilisateur #1 du mois par (count d'échanges complétés + rating moyen)
- **Quand** : Job schedulé mensuel `badgeService.awardMonthlyTopTraderBadge()`
- **Durée** : Limité au mois actuel (stocké dans `dynamicBadges`)

## Structure base de données

### Modèle User

```javascript
{
  ...
  badges: [String], // codes statiques: ['verified', 'ten_exchanges', 'five_stars']
  dynamicBadges: [  // badges temporaires (mensuels, etc.)
    { code: 'top_trader', month: '2026-02' },
    { code: 'top_trader', month: '2026-03' }
  ]
}
```

### Modèle Badge (optionnel, pour admin)
Stocker les définitions (name, description, icon) dans une collection, pour permettre admin de modifier les textes sans redéployer code.

## Flux d'intégration

### 1. **Après enregistrement utilisateur**
```
POST /api/v1/auth/register
  → await User.save()
  → await badgeService.checkAndAwardBadges(userId)
  // User obtient VERIFIED si email + name fournis
```

### 2. **Après échange complété** (lorsqu'on transite vers `status: 'completed'`)
```
PATCH /api/v1/exchanges/:id/complete
  → exchange.status = 'completed'
  → await badgeService.checkAndAwardBadges(requester)
  → await badgeService.checkAndAwardBadges(owner)
  // Vérifie TEN_EXCHANGES pour les deux participants
```

### 3. **Après review créé**
```
POST /api/v1/reviews
  → await Review.save()
  → await recipient.addRating(newRating)
  → await badgeService.checkAndAwardBadges(recipient)
  // Vérifie FIVE_STARS
```

### 4. **Job mensuel** (cron/bull)
```
// Exécuter le 1er du mois à minuit
await badgeService.awardMonthlyTopTraderBadge()
// Cherche le top trader du mois précédent et lui ajoute TOP_TRADER + month

// Optional: cleanup — supprimer TOP_TRADER si mois ancien
```

## Frontend

### Affichage des badges
- **Profile card** : afficher petit icône badge  e.g. `✓ ⭐ 👑`
- **Hover/tooltip** : afficher name + description (`'5 étoiles — Note moyenne de 5.0 après au moins 10 avis'`)
- **Badge component réutilisable** :

```jsx
<Badge code="five_stars" />  // affiche ⭐ avec tooltip
```

### Appel API pour lister badges

```
GET /api/v1/users/:id/badges
→ [ { code: 'verified', name: '...', icon: '✓' }, ... ]
```

## Avantages

✅ **Transparence** : critères publics et verifiables  
✅ **Incitatif** : encourage bonne conduite (complétude profil, échanges honnêtes)  
✅ **Scalabilité** : facile d'ajouter nouveaux badges (service modulaire)  
✅ **Contrôle** : admin peut enable/disable badges et jobs sans code  
✅ **Anti-spam** : badges temporaires (TOP_TRADER) mélangés à statiques (VERIFIED) = robustesse

## Extensions futures

- **Badges rares** : ex. "Premier échange" (limité à 100)
- **Niveaux** : Bronze/Silver/Gold Verified User
- **Révocation** : si rating decline, retirer FIVE_STARS
- **Analytics** : % utilisateurs par badge (KPI trust)
- **Push notifs** : "Vous avez obtenu le badge Top Échangeur !" 🎉
