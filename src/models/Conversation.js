const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
      }
    ],
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', index: true },
    exchange: { type: mongoose.Schema.Types.ObjectId, ref: 'Exchange', index: true },
    dernierMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
    lastActivity: { type: Date, default: Date.now, index: true },
    statut: { type: String, enum: ['active', 'bloquee'], default: 'active', index: true }
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1, lastActivity: -1 });
conversationSchema.index({ participants: 1, statut: 1, lastActivity: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
