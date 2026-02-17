const User = require('../models/User');
const { sendResponse, sendPaginatedResponse, sendErrorResponse } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const { PAGINATION } = require('../config/constants');

/**
 * Get User Profile
 * GET /api/v1/users/:id
 */
exports.getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return sendErrorResponse(res, 404, 'Utilisateur non trouvé');
  }

  // Remove sensitive data
  user.password = undefined;

  return sendResponse(res, 200, 'Utilisateur récupéré avec succès', user);
});

/**
 * Update User Profile (by own user or admin)
 * PATCH /api/v1/users/:id
 */
exports.updateUserProfile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { firstName, lastName, phone, bio, address, profileImage } = req.body;

  // Check authorization
  if (req.user._id.toString() !== id && req.user.role !== 'admin') {
    return sendErrorResponse(res, 403, 'Non autorisé à modifier ce profil');
  }

  const user = await User.findByIdAndUpdate(
    id,
    {
      firstName,
      lastName,
      phone,
      bio,
      address,
      profileImage,
    },
    { new: true, runValidators: true }
  );

  if (!user) {
    return sendErrorResponse(res, 404, 'Utilisateur non trouvé');
  }

  return sendResponse(res, 200, 'Profil mis à jour avec succès', user);
});

/**
 * Get User Statistics
 * GET /api/v1/users/:id/stats
 */
exports.getUserStats = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return sendErrorResponse(res, 404, 'Utilisateur non trouvé');
  }

  const stats = {
    itemsCount: user.itemsCount,
    exchangesCount: user.exchangesCount,
    averageRating: user.averageRating,
    totalReviews: user.totalReviews,
    successRate: user.successRate,
  };

  return sendResponse(res, 200, 'Statistiques récupérées avec succès', stats);
});

/**
 * Search Users
 * GET /api/v1/users/search
 */
exports.searchUsers = asyncHandler(async (req, res) => {
  const { q, page = 1, limit = PAGINATION.DEFAULT_LIMIT } = req.query;

  if (!q || q.length < 2) {
    return sendErrorResponse(res, 400, 'Le terme de recherche doit contenir au moins 2 caractères');
  }

  const skip = (page - 1) * limit;

  const users = await User.find({
    $or: [
      { firstName: { $regex: q, $options: 'i' } },
      { lastName: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
    ],
    isActive: true,
  })
    .select('-password')
    .limit(limit)
    .skip(skip)
    .sort({ createdAt: -1 });

  const total = await User.countDocuments({
    $or: [
      { firstName: { $regex: q, $options: 'i' } },
      { lastName: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
    ],
    isActive: true,
  });

  return sendPaginatedResponse(res, 200, 'Utilisateurs trouvés', users, {
    page,
    limit,
    total,
  });
});

/**
 * Get Top Rated Users
 * GET /api/v1/users/top-rated
 */
exports.getTopRatedUsers = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;

  const users = await User.find({ isActive: true })
    .select('-password')
    .sort({ averageRating: -1, totalReviews: -1 })
    .limit(parseInt(limit));

  return sendResponse(res, 200, 'Meilleurs utilisateurs récupérés', users);
});

/**
 * Deactivate Account
 * DELETE /api/v1/users/:id
 */
exports.deactivateAccount = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check authorization
  if (req.user._id.toString() !== id) {
    return sendErrorResponse(res, 403, 'Non autorisé');
  }

  await User.findByIdAndUpdate(id, { isActive: false }, { new: true });

  return sendResponse(res, 200, 'Compte désactivé avec succès');
});
