const mongoose = require('mongoose');
const { REVIEW_RATINGS } = require('../config/constants');

const ReviewSchema = new mongoose.Schema(
  {
    exchange: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exchange',
      required: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'La note est requise'],
      min: [REVIEW_RATINGS.MIN, `La note doit être au minimum ${REVIEW_RATINGS.MIN}`],
      max: [REVIEW_RATINGS.MAX, `La note ne peut pas dépasser ${REVIEW_RATINGS.MAX}`],
    },
    comment: {
      type: String,
      minlength: [10, 'Le commentaire doit avoir au moins 10 caractères'],
      maxlength: [1000, 'Le commentaire ne peut pas dépasser 1000 caractères'],
    },
    aspects: {
      itemCondition: Boolean,
      communication: Boolean,
      shipping: Boolean,
      wouldRecommend: Boolean,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure one review per exchange
ReviewSchema.index({ exchange: 1, reviewer: 1 }, { unique: true });
ReviewSchema.index({ reviewee: 1 });
ReviewSchema.index({ createdAt: -1 });

// Auto-update user average rating
ReviewSchema.post('save', async function () {
  const User = mongoose.model('User');
  const reviews = await this.constructor.find({
    reviewee: this.reviewee,
  });

  if (reviews.length > 0) {
    const avgRating =
      reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
    await User.findByIdAndUpdate(this.reviewee, {
      averageRating: parseFloat(avgRating.toFixed(2)),
      totalReviews: reviews.length,
    });
  }
});

module.exports = mongoose.model('Review', ReviewSchema);
