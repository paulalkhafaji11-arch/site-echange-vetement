const Item = require('../models/Item');

/**
 * Service pour trouver des articles correspondants pour un échange
 * Basé sur la valeur, la taille et la marque
 */
class MatchingService {
  /**
   * Trouve les articles compatibles pour un échange avec l'article donné
   * @param {Object} item - L'article de référence
   * @param {Object} options - Options de matching
   * @returns {Promise<Array>} Articles compatibles triés par score de correspondance
   */
  async findMatches(item, options = {}) {
    const {
      maxDistance = 30, // Écart de prix max en %
      onlyExchangeable = true,
      limit = 10,
      excludeOwner = true
    } = options;

    if (!item || !item._id) {
      throw new Error('Item is required');
    }

    const minValue = item.prix * (1 - maxDistance / 100);
    const maxValue = item.prix * (1 + maxDistance / 100);

    // Construire le filtre
    const filter = {
      _id: { $ne: item._id }, // Exclure l'article lui-même
      isPublished: true,
      disponibleEchange: true,
      statut: 'disponible',
      prix: {
        $gte: minValue,
        $lte: maxValue
      }
    };

    // Exclure les articles du propriétaire
    if (excludeOwner && item.owner) {
      filter.owner = { $ne: item.owner };
    }

    // Chercher les articles potentiels
    const candidates = await Item.find(filter)
      .populate('owner', 'name avatar rating')
      .lean();

    // Scorer les résultats basé sur la correspondance
    const scored = candidates
      .map((candidate) => ({
        ...candidate,
        matchScore: this._calculateMatchScore(item, candidate)
      }))
      .filter((c) => c.matchScore > 0)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, limit);

    return scored;
  }

  /**
   * Calcule un score de correspondance entre deux articles (0-100)
   * @private
   */
  _calculateMatchScore(itemA, itemB) {
    let score = 0;

    // 1. Score de valeur (40 points max)
    const valueDiff = Math.abs(itemA.prix - itemB.prix) / Math.max(itemA.prix, 1);
    const valueScore = Math.max(0, 40 * (1 - valueDiff));
    score += valueScore;

    // 2. Score de taille (30 points max)
    if (itemA.taille === itemB.taille) {
      score += 30;
    } else if (this._areSizeCompatible(itemA.taille, itemB.taille)) {
      score += 15;
    }

    // 3. Score de marque (20 points max)
    if (itemA.marque.toLowerCase() === itemB.marque.toLowerCase()) {
      score += 20;
    } else {
      // Petits points pour marques non identiques mais catégorisées
      score += 5;
    }

    // 4. Score d'état (10 points max)
    const stateHierarchy = { neuf: 4, tres_bon_etat: 3, bon_etat: 2, correct: 1 };
    const stateAScore = stateHierarchy[itemA.etat] || 0;
    const stateBScore = stateHierarchy[itemB.etat] || 0;
    const stateDiff = Math.abs(stateAScore - stateBScore);
    const stateScore = Math.max(0, 10 * (1 - stateDiff / 4));
    score += stateScore;

    return Math.round(score * 10) / 10; // Arrondir à 1 décimale
  }

  /**
   * Vérifie si deux tailles sont compatibles
   * @private
   */
  _areSizeCompatible(size1, size2) {
    // Groupes de tailles compatibles
    const sizeGroups = [
      ['XXS', 'XS'],
      ['S', 'M'],
      ['L', 'XL'],
      ['XXL', 'XXXL'],
      ['34', '36'],
      ['38', '40'],
      ['42', '44'],
      ['46', '48'],
      ['48', '50']
    ];

    return sizeGroups.some((group) => group.includes(size1) && group.includes(size2));
  }

  /**
   * Obtient des articles recommandés pour un utilisateur
   * Basé sur ses articles publiés
   * @param {String} userId - ID de l'utilisateur
   * @param {Number} limit - Nombre de recommandations
   */
  async getRecommendedExchangesForUser(userId, limit = 6) {
    try {
      // Obtenir les articles de l'utilisateur
      const userItems = await Item.find({
        owner: userId,
        isPublished: true,
        disponibleEchange: true
      }).lean();

      if (userItems.length === 0) {
        return [];
      }

      // Pour chaque article, chercher des correspondances
      const allMatches = new Map(); // Deduplicater avec un Map

      for (const item of userItems) {
        const matches = await this.findMatches(item, {
          maxDistance: 35,
          limit: 5,
          excludeOwner: true
        });

        matches.forEach((match) => {
          const key = match._id.toString();
          if (!allMatches.has(key)) {
            allMatches.set(key, { ...match, fromItems: [item._id] });
          } else {
            // Si on a déjà ce match, ajouter l'article source
            allMatches.get(key).fromItems.push(item._id);
          }
        });
      }

      // Trier par score et limite
      return Array.from(allMatches.values())
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting recommended exchanges:', error);
      return [];
    }
  }

  /**
   * Calcule les stats de matching pour un article
   */
  async getMatchingStats(itemId) {
    try {
      const item = await Item.findById(itemId).lean();
      if (!item) return null;

      const matches = await this.findMatches(item, { limit: 20 });

      if (matches.length === 0) {
        return {
          totalMatches: 0,
          avgScore: 0,
          bestItems: []
        };
      }

      const avgScore = Math.round(
        (matches.reduce((sum, m) => sum + m.matchScore, 0) / matches.length) * 10
      ) / 10;

      return {
        totalMatches: matches.length,
        avgScore,
        bestItems: matches.slice(0, 6)
      };
    } catch (error) {
      console.error('Error calculating matching stats:', error);
      return null;
    }
  }
}

module.exports = new MatchingService();
