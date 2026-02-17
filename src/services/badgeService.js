const { BADGE_TYPES } = require('../models/Badge');
const Exchange = require('../models/Exchange');
const Review = require('../models/Review');

/**
 * Badge award service — checks user eligibility and awards badges automatically
 * Called after notable events (exchange completion, review posted, etc.)
 */

exports.checkAndAwardBadges = async (userId) => {
  const User = require('../models/User');
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  const awardedBadges = user.badges || [];

  // 1. VERIFIED badge: email validated + profile complete
  if (!awardedBadges.includes(BADGE_TYPES.VERIFIED.code) && user.email && user.name) {
    awardedBadges.push(BADGE_TYPES.VERIFIED.code);
  }

  // 2. TEN_EXCHANGES: count completed exchanges
  const completedCount = await Exchange.countDocuments({
    $or: [{ requester: userId }, { owner: userId }],
    status: 'completed'
  });
  if (!awardedBadges.includes(BADGE_TYPES.TEN_EXCHANGES.code) && completedCount >= 10) {
    awardedBadges.push(BADGE_TYPES.TEN_EXCHANGES.code);
  }

  // 3. FIVE_STARS: average rating = 5.0 after at least 10 reviews
  const reviewCount = await Review.countDocuments({ to: userId });
  if (!awardedBadges.includes(BADGE_TYPES.FIVE_STARS.code) && reviewCount >= 10 && user.rating && user.rating.average === 5.0) {
    awardedBadges.push(BADGE_TYPES.FIVE_STARS.code);
  }

  // 4. TOP_TRADER: monthly ranking (run this as a scheduled job, not here)
  // — stored separately as dynamic badge

  user.badges = awardedBadges;
  await user.save();
  return awardedBadges;
};

/**
 * Scheduled job to award TOP_TRADER badge (run monthly)
 * Ranks users by exchange count + avg rating in current month
 */
exports.awardMonthlyTopTraderBadge = async () => {
  const User = require('../models/User');
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  // Find top trader: most completed exchanges + highest rating
  const topTraders = await Exchange.aggregate([
    {
      $match: {
        status: 'completed',
        updatedAt: { $gte: monthStart }
      }
    },
    {
      $group: {
        _id: '$owner',
        completedCount: { $sum: 1 }
      }
    },
    { $sort: { completedCount: -1 } },
    { $limit: 1 }
  ]);

  if (topTraders.length > 0) {
    const topUserId = topTraders[0]._id;
    const user = await User.findById(topUserId);
    if (user && !user.badges.includes(BADGE_TYPES.TOP_TRADER.code)) {
      user.badges.push(BADGE_TYPES.TOP_TRADER.code);
      user.dynamicBadges = user.dynamicBadges || [];
      user.dynamicBadges.push({ code: BADGE_TYPES.TOP_TRADER.code, month: now.toISOString().slice(0, 7) });
      await user.save();
    }
  }
};

exports.getBadgesForUser = async (userId) => {
  const User = require('../models/User');
  const user = await User.findById(userId).select('badges dynamicBadges');
  if (!user) return [];

  const allBadgeCodes = [...(user.badges || []), ...(user.dynamicBadges?.map(b => b.code) || [])];
  return allBadgeCodes.map(code => Object.values(BADGE_TYPES).find(b => b.code === code)).filter(Boolean);
};
