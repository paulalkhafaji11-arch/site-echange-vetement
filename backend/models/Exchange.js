const mongoose = require('mongoose');
const { EXCHANGE_STATUS } = require('../config/constants');

const ExchangeSchema = new mongoose.Schema(
  {
    // Participants
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Items Being Exchanged
    requestedItems: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Item',
      },
    ],
    offeredItems: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Item',
      },
    ],

    // Money Component
    moneyAmount: {
      type: Number,
      default: 0,
      min: [0, 'Le montant ne peut pas être négatif'],
    },
    moneyPaidBy: {
      type: String,
      enum: ['requester', 'owner', 'none'],
      default: 'none',
    },

    // Value Comparison
    metadata: {
      valueComparison: {
        requestedValue: Number,
        offeredValue: Number,
        difference: Number,
        direction: String, // 'requester_pays_owner' or 'owner_pays_requester' or 'even'
        suggestedComplement: Number,
      },
    },

    // Status
    status: {
      type: String,
      enum: Object.values(EXCHANGE_STATUS),
      default: EXCHANGE_STATUS.PENDING,
    },

    // Shipping
    shippingBy: {
      requester: {
        trackingNumber: String,
        deliveredAt: Date,
        confirmed: Boolean,
      },
      owner: {
        trackingNumber: String,
        deliveredAt: Date,
        confirmed: Boolean,
      },
    },

    // Escrow
    escrow: {
      status: {
        type: String,
        enum: ['none', 'blocked', 'disputed', 'released', 'refunded'],
        default: 'none',
      },
      blockedAmount: Number,
      blockedAt: Date,
      disputedAt: Date,
      autoReleaseAt: Date,
    },

    // Dispute
    dispute: {
      opened: Boolean,
      openedBy: mongoose.Schema.Types.ObjectId,
      openedAt: Date,
      reason: String,
      status: {
        type: String,
        enum: ['open', 'resolved', 'rejected'],
      },
      resolution: String,
    },

    // Messages & Tracking
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
    },

    // History
    statusHistory: [
      {
        status: String,
        changedAt: { type: Date, default: Date.now },
        changedBy: mongoose.Schema.Types.ObjectId,
      },
    ],

    logs: [
      {
        action: String,
        description: String,
        actor: mongoose.Schema.Types.ObjectId,
        timestamp: { type: Date, default: Date.now },
        data: mongoose.Schema.Types.Mixed,
      },
    ],

    // Timestamps
    cancelledAt: Date,
    completedAt: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
ExchangeSchema.index({ requester: 1, status: 1 });
ExchangeSchema.index({ owner: 1, status: 1 });
ExchangeSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Exchange', ExchangeSchema);
