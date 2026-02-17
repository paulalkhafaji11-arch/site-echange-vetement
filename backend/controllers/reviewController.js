const Review = require('../models/Review');
const User = require('../models/User');
const Exchange = require('../models/Exchange');
const { sendResponse, sendPaginatedResponse, sendErrorResponse } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const { PAGINATION, REVIEW_RATINGS } = require('../config/constants');

/**
 * Create Review
 * POST /api/v1/reviews
 */
exports.createReview = asyncHandler(async (req, res) => {
  const { exchangeId, rating, comment, aspects, isAnonymous } = req.body;

  // Verify exchange exists
  const exchange = await Exchange.findById(exchangeId);
  if (!exchange) {
    return sendErrorResponse(res, 404, 'Échange non trouvé');
  }

  // Verify user is involved
  if (exchange.requester.toString() !== req.user._id.toString() &&
      exchange.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez pas laisser un avis sur cet échange');
  }

  // Determine reviewee
  const reviewee = exchange.requester.toString() === req.user._id.toString()
    ? exchange.owner
    : exchange.requester;

  // Check if review already exists
  const existingReview = await Review.findOne({
    exchange: exchangeId,
    reviewer: req.user._id,
  });

  if (existingReview) {
    return sendErrorResponse(res, 409, 'Vous avez déjà laissé un avis sur cet échange');
  }

  // Create review
  const review = await Review.create({
    exchange: exchangeId,
    reviewer: req.user._id,
    reviewee,
    rating,
    comment,
    aspects,
    isAnonymous,
  });

  await review.populate('reviewer', 'firstName lastName profileImage');
  await review.populate('reviewee', 'firstName lastName');

  return sendResponse(res, 201, 'Avis créé avec succès', review);
});

/**
 * Get User Reviews
 * GET /api/v1/users/:userId/reviews
 */
exports.getUserReviews = asyncHandler(async (req, res) => {
  const { page = 1, limit = PAGINATION.DEFAULT_LIMIT, sortBy = 'createdAt' } = req.query;

  const skip = (page - 1) * limit;

  // Verify user exists
  const user = await User.findById(req.params.userId);
  if (!user) {
    return sendErrorResponse(res, 404, 'Utilisateur non trouvé');
  }

  const reviews = await Review.find({ reviewee: req.params.userId })
    .populate('reviewer', 'firstName lastName profileImage')
    .populate('exchange')
    .limit(limit)
    .skip(skip)
    .sort({ [sortBy]: -1 });

  const total = await Review.countDocuments({ reviewee: req.params.userId });

  // Calculate rating distribution
  const ratingDistribution = await Review.aggregate([
    { $match: { reviewee: user._id } },
    {
      $group: {
        _id: '$rating',
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return sendPaginatedResponse(res, 200, 'Avis récupérés', reviews, {
    page,
    limit,
    total,
    ratingDistribution,
  });
});

/**
 * Get Review Statistics
 * GET /api/v1/users/:userId/reviews/stats
 */
exports.getReviewStats = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId);
  if (!user) {
    return sendErrorResponse(res, 404, 'Utilisateur non trouvé');
  }

  const stats = await Review.aggregate([
    { $match: { reviewee: user._id } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
        recommendCount: {
          $sum: {
            $cond: ['$aspects.wouldRecommend', 1, 0],
          },
        },
      },
    },
  ]);

  const ratingDistribution = await Review.aggregate([
    { $match: { reviewee: user._id } },
    {
      $group: {
        _id: '$rating',
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: -1 } },
  ]);

  const distribution = {};
  ratingDistribution.forEach((item) => {
    distribution[item._id] = item.count;
  });

  const result = stats[0] || {
    averageRating: 0,
    totalReviews: 0,
    recommendCount: 0,
  };

  return sendResponse(res, 200, 'Statistiques des avis', {
    averageRating: parseFloat((result.averageRating || 0).toFixed(2)),
    totalReviews: result.totalReviews,
    recommendPercentage: result.totalReviews > 0
      ? parseFloat(((result.recommendCount / result.totalReviews) * 100).toFixed(2))
      : 0,
    distribution,
  });
});

/**
 * Get Single Review
 * GET /api/v1/reviews/:id
 */
exports.getReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id)
    .populate('reviewer', 'firstName lastName profileImage')
    .populate('reviewee', 'firstName lastName')
    .populate('exchange');

  if (!review) {
    return sendErrorResponse(res, 404, 'Avis non trouvé');
  }

  return sendResponse(res, 200, 'Avis récupéré', review);
});

/**
 * Update Review
 * PATCH /api/v1/reviews/:id
 */
exports.updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return sendErrorResponse(res, 404, 'Avis non trouvé');
  }

  // Check authorization
  if (review.reviewer.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez modifier que vos avis');
  }

  const { rating, comment, aspects } = req.body;

  if (rating !== undefined) {
    if (rating < REVIEW_RATINGS.MIN || rating > REVIEW_RATINGS.MAX) {
      return sendErrorResponse(res, 400, `La note doit être entre ${REVIEW_RATINGS.MIN} et ${REVIEW_RATINGS.MAX}`);
    }
    review.rating = rating;
  }

  if (comment !== undefined) review.comment = comment;
  if (aspects !== undefined) review.aspects = aspects;

  await review.save();
  await review.populate('reviewer', 'firstName lastName profileImage');
  await review.populate('reviewee', 'firstName lastName');

  return sendResponse(res, 200, 'Avis mis à jour', review);
});

/**
 * Delete Review
 * DELETE /api/v1/reviews/:id
 */
exports.deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return sendErrorResponse(res, 404, 'Avis non trouvé');
  }

  // Check authorization
  if (review.reviewer.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez supprimer que vos avis');
  }

  await Review.findByIdAndDelete(req.params.id);

  return sendResponse(res, 200, 'Avis supprimé');
});

/**
 * Get Recent Reviews
 * GET /api/v1/reviews/recent
 */
exports.getRecentReviews = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;

  const reviews = await Review.find()
    .populate('reviewer', 'firstName lastName profileImage')
    .populate('reviewee', 'firstName lastName')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit));

  return sendResponse(res, 200, 'Avis récents', reviews);
});
