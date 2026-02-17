const mongoose = require('mongoose');

const SwapRequestSchema = new mongoose.Schema(
  {
    // Participants
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Le demandeur est requis'],
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Le destinataire est requis'],
    },

    // Items
    itemOffered: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, "L'article offert est requis"],
    },
    itemRequested: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, "L'article demandé est requis"],
    },

    // Status
    status: {
      type: String,
      enum: ['pending', 'accepted', 'refused'],
      default: 'pending',
    },

    // Message (optional)
    message: {
      type: String,
      maxlength: [500, 'Le message ne peut pas dépasser 500 caractères'],
    },

    // Response from receiver
    responseMessage: {
      type: String,
      maxlength: [500, 'Le message de réponse ne peut pas dépasser 500 caractères'],
    },

    // Dates
    respondedAt: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for better query performance
SwapRequestSchema.index({ requester: 1, status: 1 });
SwapRequestSchema.index({ receiver: 1, status: 1 });
SwapRequestSchema.index({ createdAt: -1 });
SwapRequestSchema.index({ status: 1 });

// Prevent duplicate swap requests for the same items
SwapRequestSchema.index(
  { requester: 1, itemOffered: 1, itemRequested: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);

// Virtual to check if swap is still valid (items not sold/deleted)
SwapRequestSchema.virtual('isValid').get(function () {
  return this.status === 'pending';
});

module.exports = mongoose.model('SwapRequest', SwapRequestSchema);
