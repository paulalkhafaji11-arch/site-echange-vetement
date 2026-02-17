const mongoose = require('mongoose');

const badgeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String },
    icon: { type: String },
    criteria: mongoose.Schema.Types.Mixed, // e.g., { type: 'rating', minValue: 5.0 }
    awardedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// Predefined badge types (static data)
const BADGE_TYPES = {
  VERIFIED: { code: 'verified', name: 'Utilisateur vérifié', description: 'Email validé et profil complété', icon: '✓' },
  TEN_EXCHANGES: { code: 'ten_exchanges', name: '10 échanges réussis', description: 'A complété 10 échanges avec succès', icon: '🔄' },
  FIVE_STARS: { code: 'five_stars', name: '5 étoiles', description: 'Note moyenne de 5.0 après au moins 10 avis', icon: '⭐' },
  TOP_TRADER: { code: 'top_trader', name: 'Top échangeur du mois', description: 'Plus actif et mieux noté du mois', icon: '👑' }
};

module.exports = { Badge: mongoose.model('Badge', badgeSchema), BADGE_TYPES };
