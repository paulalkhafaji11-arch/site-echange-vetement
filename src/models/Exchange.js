
const mongoose = require('mongoose');
const statusesConfig = require('../config/statuses');

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true, index: true },
    at: { type: Date, default: Date.now },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    metadata: mongoose.Schema.Types.Mixed
  },
  { _id: false }
);

const exchangeSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    itemsRequested: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Item' }],
    itemsOffered: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Item' }],
    // flexible status (string) and history for audit and future extensibility
    status: { type: String, default: statusesConfig.DEFAULT_STATUSES[0], index: true },
    statusHistory: [statusHistorySchema],
    // messages (referenced) to support chat later
    messages: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Message' }],
    // payment information placeholder (Stripe etc.)
    payment: {
      provider: String,
      providerPaymentId: String,
      amount: Number,
      currency: { type: String, default: 'EUR' },
      status: { type: String, default: 'pending' } // pending, blocked, released, refunded
    },
    // escrow information
    escrow: {
      status: { type: String, default: 'none' }, // none, blocked, released, disputed, refunded
      blockedAt: Date,
      BlockedAmount: Number, // in cents
      blockedCurrency: String,
      requesterConfirmedReceipt: { type: Boolean, default: false },
      requesterConfirmedAt: Date,
      ownerConfirmedReceipt: { type: Boolean, default: false },
      ownerConfirmedAt: Date,
      releasedAt: Date,
      autoReleaseAt: Date,
      autoReleasedAt: Date
    },
    // dispute information
    dispute: {
      status: { type: String, enum: ['none', 'open', 'resolved', 'refunded'], default: 'none' },
      openedBy: mongoose.Schema.Types.ObjectId,
      openedAt: Date,
      reason: String,
      resolution: String,
      resolvedAt: Date,
      resolver: mongoose.Schema.Types.ObjectId
    },
    // shipping / tracking info
    shipping: {
      carrier: String,
      trackingNumber: String,
      status: String,
      labelUrl: String,
      address: {
        name: String,
        line1: String,
        line2: String,
        city: String,
        postcode: String,
        country: String
      }
    },
    shippingBy: {
      requester: {
        carrier: String,
        trackingNumber: String,
        status: String,
        labelUrl: String,
        shippedAt: Date,
        deliveredAt: Date
      },
      owner: {
        carrier: String,
        trackingNumber: String,
        status: String,
        labelUrl: String,
        shippedAt: Date,
        deliveredAt: Date
      }
    },
    // shipments references (for detailed tracking)
    shipments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Shipment' }],
    // reviews references (created after completion)
    reviews: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Review' }],
    metadata: mongoose.Schema.Types.Mixed,
    logs: [
      {
        at: { type: Date, default: Date.now },
        message: String,
        actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
      }
    ]
  },
  { timestamps: true }
);

exchangeSchema.index({ status: 1, createdAt: -1 });

// Initialize status history on creation
exchangeSchema.pre('save', function (next) {
  if (this.isNew) {
    this.statusHistory = this.statusHistory || [];
    this.statusHistory.push({ status: this.status });
  }
  next();
});

// Instance method to change status with basic validation against allowed transitions
exchangeSchema.methods.setStatus = async function (newStatus, actor = null, metadata = {}) {
  const from = this.status;
  if (!statusesConfig.isValidStatus(newStatus)) {
    throw new Error(`Invalid status: ${newStatus}`);
  }
  if (!statusesConfig.isValidTransition(from, newStatus)) {
    // allow forced transition if explicit metadata.force === true
    if (!metadata.force) throw new Error(`Invalid status transition from ${from} to ${newStatus}`);
  }

  this.status = newStatus;
  this.statusHistory.push({ status: newStatus, actor, metadata });
  this.logs = this.logs || [];
  this.logs.push({ message: `Status changed from ${from} to ${newStatus}`, actor });
  return this.save();
};

module.exports = mongoose.model('Exchange', exchangeSchema);
