const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    exchange: { type: mongoose.Schema.Types.ObjectId, ref: 'Exchange', required: true, index: true },
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String },
    metadata: mongoose.Schema.Types.Mixed
  },
  { timestamps: true }
);

// prevent duplicate review by same user on same exchange
reviewSchema.index({ exchange: 1, from: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
