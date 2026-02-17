# Système d'Escrow - Documentation Technique

## 🎯 Vue d'ensemble

Le système d'escrow sécurise les échanges en bloquant les fonds jusqu'à ce que les deux parties confirment la réception de leurs articles. C'est un mécanisme fondamental de confiance.

## 💰 Cycle de vie d'une transaction

```
┌─────────────────────────────────────────────────────────────────┐
│                    VIE D'UNE TRANSACTION                         │
└─────────────────────────────────────────────────────────────────┘

1. CRÉATION D'ÉCHANGE
   ├─ Utilisateur A propose à B
   ├─ Articles sélectionnés
   └─ Montant calculé (si besoin)

2. ACCEPTATION
   ├─ B accepte la proposition
   ├─ Transaction créée (si moneyAmount > 0)
   ├─ Escrow.status = 'blocked'
   ├─ Escrow.blockedAt = maintenant
   └─ Transaction.status = 'blocked'

3. EXPÉDITION
   ├─ A expédie ses articles
   ├─ B expédie ses articles
   └─ Statut → 'both_shipped'

4. RÉCEPTION & CONFIRMATION
   ├─ A reçoit et confirme
   ├─ B reçoit et confirme
   ├─ Escrow.status = 'released'
   ├─ Escrow.autoReleaseAt = vide
   └─ Transaction.status = 'released'

5. FIN
   └─ Exchange.status = 'completed'
```

## 🔒 États de l'Escrow

### Status
- `none` : Aucune transaction (échange gratuit)
- `blocked` : Fonds bloqués après acceptation
- `disputed` : Litige ouvert, fonds gelés
- `released` : Fonds libérés au vendeur
- `refunded` : Fonds remboursés à l'acheteur

### Properties
```javascript
escrow: {
  status: String,              // État actuel
  blockedAmount: Number,       // Montant bloqué
  blockedAt: Date,             // Quand bloqué
  disputedAt: Date,            // Quand litige ouvert
  autoReleaseAt: Date,         // Quand auto-release prévu
}
```

## 📊 État détaillé d'une transaction

```javascript
{
  _id: ObjectId,
  exchange: ObjectId,
  payer: ObjectId,             // Celui qui paie
  payee: ObjectId,             // Celui qui reçoit
  amount: Number,
  status: String,              // PENDING|BLOCKED|RELEASED|REFUNDED|DISPUTED
  paymentMethod: String,       // escrow|stripe|paypal|bank_transfer
  blockedAt: Date,             // Quand bloqué
  releasedAt: Date,            // Quand libéré
  refundedAt: Date,            // Quand remboursé
  note: String,                // Description/résolution
  metadata: {}
}
```

## 🔄 Flux du code

### 1. Création d'échange

```javascript
exports.createExchange = asyncHandler(async (req, res) => {
  const { ownerId, requestedItemIds, offeredItemIds, moneyAmount } = req.body;

  // Calcul de la comparaison de valeur
  const valueComparison = calculateValueComparison(
    requestedItems, 
    offeredItems
  );

  // Création de l'échange
  const exchange = await Exchange.create({
    requester: req.user._id,
    owner: ownerId,
    requestedItems: requestedItemIds,
    offeredItems: offeredItemIds,
    moneyAmount: moneyAmount || valueComparison.suggestedComplement,
    metadata: { valueComparison },
    status: EXCHANGE_STATUS.PENDING,
    escrow: { status: 'none' },
    statusHistory: [{ status: PENDING, changedBy: req.user._id }]
  });

  return sendResponse(res, 201, 'Exchange created', exchange);
});
```

### 2. Acceptation & Blocage des fonds

```javascript
exports.acceptExchange = asyncHandler(async (req, res) => {
  const exchange = await Exchange.findById(req.params.id);

  // Vérifications
  if (exchange.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Unauthorized');
  }

  if (exchange.status !== EXCHANGE_STATUS.PENDING) {
    return sendErrorResponse(res, 400, 'Cannot accept');
  }

  // Créer transaction si montant > 0
  if (exchange.moneyAmount > 0) {
    const payer = exchange.moneyPaidBy === 'requester' 
      ? exchange.requester 
      : exchange.owner;
    
    const payee = exchange.moneyPaidBy === 'requester' 
      ? exchange.owner 
      : exchange.requester;

    await Transaction.create({
      exchange: exchange._id,
      payer,
      payee,
      amount: exchange.moneyAmount,
      status: TRANSACTION_STATUS.BLOCKED,  // ← CLÉS
      blockedAt: new Date(),               // ← CLÉS
    });
  }

  // Mettre à jour escrow
  exchange.status = EXCHANGE_STATUS.ACCEPTED;
  exchange.escrow.status = 'blocked';      // ← BLOCAGE
  exchange.escrow.blockedAt = new Date();  // ← TIMESTAMP
  exchange.escrow.blockedAmount = exchange.moneyAmount;
  
  // Auto-release après 7 jours
  const autoReleaseDate = new Date();
  autoReleaseDate.setDate(
    autoReleaseDate.getDate() + parseInt(process.env.ESCROW_AUTO_RELEASE_DAYS || 7)
  );
  exchange.escrow.autoReleaseAt = autoReleaseDate;

  exchange.statusHistory.push({
    status: EXCHANGE_STATUS.ACCEPTED,
    changedBy: req.user._id
  });

  await exchange.save();

  return sendResponse(res, 200, 'Exchange accepted', exchange);
});
```

### 3. Confirmation de réception

```javascript
exports.confirmReceipt = asyncHandler(async (req, res) => {
  const exchange = await Exchange.findById(req.params.id);

  // ✓ Impossible si litige ouvert
  if (exchange.dispute && exchange.dispute.status === 'open') {
    return sendErrorResponse(res, 400, 'Cannot confirm while disputed');
  }

  // Déterminer si requester ou owner
  const isRequester = exchange.requester.toString() === req.user._id.toString();
  const shippingField = isRequester ? 'requester' : 'owner';

  // Marquer comme confirmé
  exchange.shippingBy[shippingField].confirmed = true;

  // Si les DEUX ont confirmé → RELEASE
  if (exchange.shippingBy.requester.confirmed && 
      exchange.shippingBy.owner.confirmed) {
    
    exchange.status = EXCHANGE_STATUS.COMPLETED;
    exchange.completedAt = new Date();

    // Libérer l'escrow
    if (exchange.escrow.status === 'blocked') {
      exchange.escrow.status = 'released';
      exchange.escrow.autoReleaseAt = null; // Pas d'auto-release
      
      // Mettre à jour la transaction
      if (exchange.moneyAmount > 0) {
        await Transaction.findOneAndUpdate(
          { exchange: exchange._id },
          {
            status: TRANSACTION_STATUS.RELEASED,
            releasedAt: new Date()
          }
        );
      }
    }
  }

  await exchange.save();

  return sendResponse(res, 200, 'Receipt confirmed', exchange);
});
```

### 4. Ouverture d'un litige

```javascript
exports.openDispute = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const exchange = await Exchange.findById(req.params.id);

  // Ouvrir le litige
  exchange.dispute = {
    opened: true,
    openedBy: req.user._id,
    openedAt: new Date(),
    reason,
    status: 'open'
  };

  // ✗ GELER L'ESCROW
  exchange.status = EXCHANGE_STATUS.DISPUTE;
  exchange.escrow.status = 'disputed';      // ← CHANGEMENT CRUCIAL
  exchange.escrow.disputedAt = new Date();
  exchange.escrow.autoReleaseAt = null;     // ← ANNULER AUTO-RELEASE

  await exchange.save();

  // Notifier support/admin
  console.log(`Dispute opened for exchange ${exchange._id}`);

  return sendResponse(res, 200, 'Dispute opened', exchange);
});
```

### 5. Auto-release (Background job)

```javascript
// Dans server.js ou un service dédié
setInterval(async () => {
  try {
    const now = new Date();

    // Trouver tous les exchanges avec auto-release à faire
    const exchangesToRelease = await Exchange.find({
      'escrow.status': 'blocked',
      'escrow.autoReleaseAt': { $lte: now }
    });

    for (const exchange of exchangesToRelease) {
      // Vérifier que les deux ont livré
      const requesterDelivered = exchange.shippingBy.requester.deliveredAt;
      const ownerDelivered = exchange.shippingBy.owner.deliveredAt;

      if (requesterDelivered && ownerDelivered) {
        // Libérer les fonds
        exchange.escrow.status = 'released';
        exchange.escrow.releasedAt = new Date();
        exchange.escrow.autoReleaseAt = null;

        // Mettre à jour la transaction
        await Transaction.findOneAndUpdate(
          { exchange: exchange._id },
          {
            status: TRANSACTION_STATUS.RELEASED,
            releasedAt: new Date()
          }
        );

        // Compléter l'échange
        if (!exchange.shippingBy.requester.confirmed && 
            !exchange.shippingBy.owner.confirmed) {
          exchange.status = EXCHANGE_STATUS.COMPLETED;
          exchange.completedAt = new Date();
        }

        await exchange.save();

        console.log(`Auto-released escrow for exchange ${exchange._id}`);
      }
    }
  } catch (error) {
    console.error('Error in auto-release job:', error);
  }
}, 60 * 60 * 1000); // Toutes les heures
```

## ⚠️ Règles Critiques

### JAMAIS faire:
```javascript
// ✗ Sauter des étapes
exchange.escrow.status = 'released'; // Sans être 'blocked' d'abord

// ✗ Release sans vérifier les confirmations
if (req.body.action === 'release') {
  exchange.escrow.status = 'released');

// ✗ Ignorer les litiges
exchange.escrow.status = 'released'; // Même si dispute.status === 'open'

// ✗ Double release
transaction.status = TRANSACTION_STATUS.RELEASED;
transaction.releasedAt = new Date();
// ... plus tard
transaction.status = TRANSACTION_STATUS.RELEASED; // Re-release!
```

### TOUJOURS faire:
```javascript
// ✓ Vérifier l'état actuel
if (exchange.escrow.status !== 'blocked') {
  return sendErrorResponse(res, 400, 'Not in blocked state');
}

// ✓ Vérifier les conditions métier
if (!exchange.shippingBy.requester.confirmed ||
    !exchange.shippingBy.owner.confirmed) {
  return sendErrorResponse(res, 400, 'Not all confirmed');
}

// ✓ Checker les litiges
if (exchange.dispute?.status === 'open') {
  return sendErrorResponse(res, 400, 'Dispute open');
}

// ✓ Mettre à jour en transaction atomique
session = await mongoose.startSession();
await exchange.save({ session });
await transaction.save({ session });
await session.commitTransaction();
```

## 💹 Seuil de Valeur Dynamique

```javascript
function calculateValueThreshold(requestedValue, offeredValue) {
  const minValue = Math.min(requestedValue, offeredValue);
  
  // max(5€, 10% de la valeur la plus basse)
  return Math.max(5, minValue * 0.1);
}

// Exemples:
calculateValueThreshold(100, 90);  // max(5, 9) = 9€
calculateValueThreshold(50, 40);   // max(5, 4) = 5€
calculateValueThreshold(10, 5);    // max(5, 0.5) = 5€
```

## 🛡️ Sécurité

### Audit Trail
```javascript
exchange.logs.push({
  action: 'ESCROW_RELEASED',
  description: 'Escrow released after receipt confirmation',
  actor: req.user._id,
  timestamp: new Date(),
  data: {
    previousStatus: 'blocked',
    newStatus: 'released',
    amount: exchange.escrow.blockedAmount
  }
});
```

### Timestamps
```javascript
// Toujours tracer les moments clés
escrow: {
  blockedAt: Date,      // Quand bloqué
  disputedAt: Date,     // Quand litige
  releasedAt: Date,     // Quand libéré
  refundedAt: Date,     // Quand remboursé
  autoReleaseAt: Date   // Deadline auto-release
}
```

## 📈 Métriques

```javascript
// Récupérer les statistiques d'escrow
const stats = await Transaction.aggregate([
  {
    $group: {
      _id: '$status',
      count: { $sum: 1 },
      totalAmount: { $sum: '$amount' }
    }
  }
]);

/*
Résultat:
[
  { _id: 'blocked', count: 25, totalAmount: 500 },
  { _id: 'released', count: 120, totalAmount: 2400 },
  { _id: 'refunded', count: 5, totalAmount: 100 }
]
*/
```

## 🔧 Erreurs courantes à éviter

### 1. Race Condition
```javascript
// ✗ Mauvais
const exchange = await Exchange.findById(id);
if (exchange.escrow.status === 'blocked') {
  exchange.escrow.status = 'released';
  // Mais un autre processus pourrait avoir changé l'état!
  await exchange.save();
}

// ✓ Bon - Utiliser findByIdAndUpdate atomic
const updated = await Exchange.findByIdAndUpdate(
  id,
  {
    $set: {
      'escrow.status': 'released',
      'escrow.releasedAt': new Date()
    }
  },
  { new: true }
);
if (!updated) return sendErrorResponse(res, 400, 'Already updated');
```

### 2. Oublier la Transaction liée
```javascript
// ✗ Mauvais
exchange.escrow.status = 'released';
await exchange.save();
// Transaction jamais mise à jour!

// ✓ Bon
exchange.escrow.status = 'released';
await exchange.save();

await Transaction.findOneAndUpdate(
  { exchange: exchange._id },
  { status: TRANSACTION_STATUS.RELEASED, releasedAt: new Date() }
);
```

### 3. Montant bloqué incorrect
```javascript
// ✗ Mauvais
exchange.escrow.blockedAmount = exchange.moneyAmount;
// Mais s'il y a eu une modification après création?

// ✓ Bon
const transaction = await Transaction.findOne({ exchange: exchange._id });
exchange.escrow.blockedAmount = transaction.amount;
```

---

**Respecter ce système garantit la sécurité financière de la plateforme!**
