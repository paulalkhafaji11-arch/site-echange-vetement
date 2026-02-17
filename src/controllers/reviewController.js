const Review = require('../models/Review');
const Exchange = require('../models/Exchange');
const User = require('../models/User');
const AppError = require('../utils/AppError');

// POST /api/v1/reviews
// body: { exchange, to, rating, comment }
exports.createReview = async (req, res, next) => {
  try {
    const { exchange: exchangeId, to, rating, comment } = req.body;
    const from = req.user._id;

    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      return next(new AppError('Rating must be between 1 and 5', 400));
    }

    const exchange = await Exchange.findById(exchangeId);
    if (!exchange) return next(new AppError('Exchange not found', 404));

    // Only allow reviews for completed exchanges
    if (exchange.status !== 'completed') {
      return next(new AppError('Can only review after exchange is completed', 400));
    }

    // Ensure the reviewer is a participant and 'to' is the other participant
    const isRequester = exchange.requester.toString() === from.toString();
    const isOwner = exchange.owner.toString() === from.toString();
    if (!isRequester && !isOwner) {
      return next(new AppError('You are not a participant of this exchange', 403));
    }

    const otherId = isRequester ? exchange.owner.toString() : exchange.requester.toString();
    if (otherId !== to.toString()) {
      return next(new AppError('Invalid review target for this exchange', 400));
    }

    // Prevent duplicate review (unique index also enforces but we handle gracefully)
    const existing = await Review.findOne({ exchange: exchangeId, from });
    if (existing) {
      return next(new AppError('You have already reviewed this exchange', 409));
    }

    const review = new Review({ exchange: exchangeId, from, to, rating, comment });
    await review.save();

    // Attach review to exchange
    await Exchange.findByIdAndUpdate(exchangeId, { $push: { reviews: review._id } });

    // Update recipient rating
    const recipient = await User.findById(to);
    if (recipient) {
      // Use existing addRating helper
      await recipient.addRating(rating);

      // Check if user should get reliable badge (>10 successful exchanges)
      const completedCount = await Exchange.countDocuments({
        $or: [{ requester: to }, { owner: to }],
        status: 'completed'
      });

      if (completedCount > 10 && !recipient.badges.includes('reliable_user')) {
        recipient.badges.push('reliable_user');
        await recipient.save();
      }
    }

    const populatedReview = await review.populate('from to');

    res.status(201).json({
      status: 'success',
      data: populatedReview
    });
  } catch (err) {
    // Handle duplicate key
    if (err.code === 11000) {
      return next(new AppError('You have already reviewed this exchange', 409));
    }
    next(err);
  }
};

// GET /api/v1/reviews/user/:userId
// Get all reviews for a user
exports.getUserReviews = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const reviews = await Review.find({ to: userId })
      .populate('from', 'name avatar rating')
      .populate('exchange', 'status createdAt')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Review.countDocuments({ to: userId });

    res.status(200).json({
      status: 'success',
      data: {
        reviews,
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          count: reviews.length,
          totalRecords: total
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/reviews/exchange/:exchangeId
// Get reviews for an exchange
exports.getExchangeReviews = async (req, res, next) => {
  try {
    const { exchangeId } = req.params;

    const reviews = await Review.find({ exchange: exchangeId })
      .populate('from', 'name avatar')
      .populate('to', 'name avatar');

    res.status(200).json({
      status: 'success',
      data: reviews
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/reviews/:id
// Get single review
exports.getReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id)
      .populate('from to exchange');

    if (!review) {
      return next(new AppError('Review not found', 404));
    }

    res.status(200).json({
      status: 'success',
      data: review
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/reviews/:id
// Delete review (only by reviewer or admin)
exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return next(new AppError('Review not found', 404));
    }

    // Only reviewer or admin can delete
    if (review.from.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return next(new AppError('Not authorized to delete this review', 403));
    }

    // Remove review from exchange
    await Exchange.findByIdAndUpdate(review.exchange, { $pull: { reviews: review._id } });

    // Recalculate rating for recipient
    const recipient = await User.findById(review.to);
    if (recipient) {
      const allReviews = await Review.find({ to: review.to });
      if (allReviews.length > 0) {
        const totalRating = allReviews.reduce((sum, r) => sum + r.rating, 0);
        recipient.rating.average = totalRating / allReviews.length;
        recipient.rating.count = allReviews.length;
      } else {
        recipient.rating.average = 0;
        recipient.rating.count = 0;
      }

      // Remove reliable_user badge if count drops to 10 or below
      const completedCount = await Exchange.countDocuments({
        $or: [{ requester: review.to }, { owner: review.to }],
        status: 'completed'
      });
      if (completedCount <= 10) {
        recipient.badges = recipient.badges.filter((b) => b !== 'reliable_user');
      }

      await recipient.save();
    }

    await Review.findByIdAndDelete(req.params.id);

    res.status(200).json({
      status: 'success',
      message: 'Review deleted'
    });
  } catch (err) {
    next(err);
  }
};

