const mongoose = require('mongoose');
const { TRANSACTION_STATUS } = require('../config/constants');

const TransactionSchema = new mongoose.Schema(
  {
    exchange: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exchange',
      required: true,
    },
    payer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    payee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Le montant ne peut pas être négatif'],
    },
    status: {
      type: String,
      enum: Object.values(TRANSACTION_STATUS),
      default: TRANSACTION_STATUS.PENDING,
    },
    paymentMethod: {
      type: String,
      enum: ['escrow', 'stripe', 'paypal', 'bank_transfer'],
      default: 'escrow',
    },
    blockedAt: Date,
    releasedAt: Date,
    refundedAt: Date,
    note: String,
    metadata: {
      transactionId: String, // External payment provider ID
      receiptUrl: String,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
TransactionSchema.index({ exchange: 1 });
TransactionSchema.index({ payer: 1, status: 1 });
TransactionSchema.index({ payee: 1, status: 1 });
TransactionSchema.index({ status: 1 });
TransactionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Transaction', TransactionSchema);
