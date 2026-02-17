const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true
    },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contenu: { type: String, required: true, trim: true },
    lu: { type: Boolean, default: false, index: true },
    vu: { type: Boolean, default: false, index: true },
    vuAt: { type: Date },
    date: { type: Date, default: Date.now, index: true },
    softDelete: { type: Boolean, default: false, index: true },
    reported: { type: Boolean, default: false, index: true },
    reports: [
      {
        reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        reason: { type: String, maxLength: 500 },
        createdAt: { type: Date, default: Date.now }
      }
    ]
  },
  { timestamps: true }
);

// text index to allow searching inside messages if needed
messageSchema.index({ contenu: 'text' });
messageSchema.index({ conversationId: 1, date: -1 });
messageSchema.index({ conversationId: 1, vu: 1, softDelete: 1, sender: 1 });
messageSchema.index({ reported: 1, date: -1 });

module.exports = mongoose.model('Message', messageSchema);
