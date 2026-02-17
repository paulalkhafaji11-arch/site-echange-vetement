const Message = require('../models/Message');
const User = require('../models/User');
const Exchange = require('../models/Exchange');
const { sendResponse, sendPaginatedResponse, sendErrorResponse } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const { PAGINATION } = require('../config/constants');

/**
 * Send Message
 * POST /api/v1/messages
 */
exports.sendMessage = asyncHandler(async (req, res) => {
  const { recipientId, exchangeId, content } = req.body;

  // Verify recipient exists
  const recipient = await User.findById(recipientId);
  if (!recipient) {
    return sendErrorResponse(res, 404, 'Destinataire non trouvé');
  }

  // If exchange is provided, verify user is involved
  if (exchangeId) {
    const exchange = await Exchange.findById(exchangeId);
    if (!exchange) {
      return sendErrorResponse(res, 404, 'Échange non trouvé');
    }

    if (exchange.requester.toString() !== req.user._id.toString() &&
        exchange.owner.toString() !== req.user._id.toString()) {
      return sendErrorResponse(res, 403, 'Vous n\'êtes pas impliqué dans cet échange');
    }
  }

  const message = await Message.create({
    sender: req.user._id,
    recipient: recipientId,
    exchange: exchangeId,
    content,
  });

  await message.populate('sender', 'firstName lastName profileImage');
  await message.populate('recipient', 'firstName lastName profileImage');

  return sendResponse(res, 201, 'Message envoyé', message);
});

/**
 * Get Messages with User
 * GET /api/v1/messages/:userId
 */
exports.getConversation = asyncHandler(async (req, res) => {
  const { page = 1, limit = PAGINATION.DEFAULT_LIMIT } = req.query;
  const { userId } = req.params;

  const skip = (page - 1) * limit;

  const messages = await Message.find({
    $or: [
      { sender: req.user._id, recipient: userId },
      { sender: userId, recipient: req.user._id },
    ],
  })
    .populate('sender', 'firstName lastName profileImage')
    .populate('recipient', 'firstName lastName profileImage')
    .populate('exchange')
    .limit(limit)
    .skip(skip)
    .sort({ createdAt: -1 });

  const total = await Message.countDocuments({
    $or: [
      { sender: req.user._id, recipient: userId },
      { sender: userId, recipient: req.user._id },
    ],
  });

  return sendPaginatedResponse(res, 200, 'Conversation récupérée', messages.reverse(), {
    page,
    limit,
    total,
  });
});

/**
 * Get Messages for Exchange
 * GET /api/v1/exchanges/:exchangeId/messages
 */
exports.getExchangeMessages = asyncHandler(async (req, res) => {
  const { page = 1, limit = PAGINATION.DEFAULT_LIMIT } = req.query;
  const { exchangeId } = req.params;

  const skip = (page - 1) * limit;

  // Verify user is involved in exchange
  const exchange = await Exchange.findById(exchangeId);
  if (!exchange) {
    return sendErrorResponse(res, 404, 'Échange non trouvé');
  }

  if (exchange.requester.toString() !== req.user._id.toString() &&
      exchange.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous n\'êtes pas impliqué dans cet échange');
  }

  const messages = await Message.find({ exchange: exchangeId })
    .populate('sender', 'firstName lastName profileImage')
    .populate('recipient', 'firstName lastName profileImage')
    .limit(limit)
    .skip(skip)
    .sort({ createdAt: -1 });

  const total = await Message.countDocuments({ exchange: exchangeId });

  return sendPaginatedResponse(res, 200, 'Messages récupérés', messages.reverse(), {
    page,
    limit,
    total,
  });
});

/**
 * Get Unread Messages Count
 * GET /api/v1/messages/unread/count
 */
exports.getUnreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await Message.countDocuments({
    recipient: req.user._id,
    isRead: false,
  });

  return sendResponse(res, 200, 'Nombre de messages non lus', { unreadCount });
});

/**
 * Mark Message as Read
 * PATCH /api/v1/messages/:id/read
 */
exports.markAsRead = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.id);

  if (!message) {
    return sendErrorResponse(res, 404, 'Message non trouvé');
  }

  if (message.recipient.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Non autorisé');
  }

  message.isRead = true;
  message.readAt = new Date();
  await message.save();

  return sendResponse(res, 200, 'Message marqué comme lu', message);
});

/**
 * Mark All Messages as Read for User
 * PATCH /api/v1/messages/read/all
 */
exports.markAllAsRead = asyncHandler(async (req, res) => {
  const { senderId } = req.body;

  const result = await Message.updateMany(
    {
      recipient: req.user._id,
      sender: senderId,
      isRead: false,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    }
  );

  return sendResponse(res, 200, 'Messages marqués comme lus', {
    modifiedCount: result.modifiedCount,
  });
});

/**
 * Delete Message
 * DELETE /api/v1/messages/:id
 */
exports.deleteMessage = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.id);

  if (!message) {
    return sendErrorResponse(res, 404, 'Message non trouvé');
  }

  if (message.sender.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Non autorisé');
  }

  await Message.findByIdAndDelete(req.params.id);

  return sendResponse(res, 200, 'Message supprimé');
});

/**
 * Get User Conversations (List)
 * GET /api/v1/messages/conversations
 */
exports.getConversations = asyncHandler(async (req, res) => {
  // Get distinct users that current user has messaged
  const messages = await Message.aggregate([
    {
      $match: {
        $or: [
          { sender: req.user._id },
          { recipient: req.user._id },
        ],
      },
    },
    {
      $group: {
        _id: {
          $cond: [
            { $eq: ['$sender', req.user._id] },
            '$recipient',
            '$sender',
          ],
        },
        lastMessage: { $last: '$content' },
        lastMessageDate: { $last: '$createdAt' },
        unreadCount: {
          $sum: {
            $cond: [
              { $and: [
                { $eq: ['$recipient', req.user._id] },
                { $eq: ['$isRead', false] },
              ]},
              1,
              0,
            ],
          },
        },
      },
    },
    {
      $sort: { lastMessageDate: -1 },
    },
  ]);

  // Populate user details
  const conversations = await Promise.all(
    messages.map(async (msg) => {
      const user = await User.findById(msg._id).select('firstName lastName profileImage averageRating');
      return {
        user,
        lastMessage: msg.lastMessage,
        lastMessageDate: msg.lastMessageDate,
        unreadCount: msg.unreadCount,
      };
    })
  );

  return sendResponse(res, 200, 'Conversations récupérées', conversations);
});
