const User = require('../models/User');
const badgeService = require('../services/badgeService');
const AppError = require('../utils/AppError');

exports.getUserBadges = async (req, res, next) => {
  try {
    const { id } = req.params;
    const badges = await badgeService.getBadgesForUser(id);
    res.json({ success: true, data: badges });
  } catch (err) {
    next(err);
  }
};
