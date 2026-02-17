const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    exchange: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exchange',
    },
    content: {
      type: String,
      required: [true, 'Le contenu du message est requis'],
      minlength: [1, 'Le message ne peut pas être vide'],
      maxlength: [5000, 'Le message ne peut pas dépasser 5000 caractères'],
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: Date,
    attachments: [
      {
        type: String,
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Auto-set readAt when marking as read
MessageSchema.pre('save', function (next) {
  if (this.isRead && !this.readAt) {
    this.readAt = new Date();
  }
  next();
});

// Indexes
MessageSchema.index({ sender: 1, recipient: 1 });
MessageSchema.index({ exchange: 1 });
MessageSchema.index({ isRead: 1 });
MessageSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Message', MessageSchema);
