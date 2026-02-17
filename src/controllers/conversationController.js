const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Item = require('../models/Item');
const Exchange = require('../models/Exchange');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const ensureParticipant = (conversation, userId) => {
  const isParticipant = conversation.participants.some((id) => id.toString() === userId.toString());
  if (!isParticipant) throw new AppError('Access denied', 403);
};

// POST /api/v1/conversations
// body: { participants: [userId], item?, exchange? }
exports.createConversation = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { participants = [], item, exchange } = req.body;

    const uniqueParticipants = new Set(participants.map((id) => id.toString()));
    uniqueParticipants.add(userId.toString());

    const participantIds = Array.from(uniqueParticipants);
    if (participantIds.length < 2) return next(new AppError('At least two participants are required', 400));

    const blockedByOthers = await User.exists({ _id: { $in: participantIds }, blockedUsers: userId });
    if (blockedByOthers) return next(new AppError('You are blocked by a participant', 403));

    const blockedByUser = await User.exists({ _id: userId, blockedUsers: { $in: participantIds } });
    if (blockedByUser) return next(new AppError('You have blocked a participant', 403));

    if (item) {
      const exists = await Item.exists({ _id: item });
      if (!exists) return next(new AppError('Item not found', 404));
    }

    if (exchange) {
      const exists = await Exchange.exists({ _id: exchange });
      if (!exists) return next(new AppError('Exchange not found', 404));
    }

    const conversation = new Conversation({
      participants: participantIds,
      item,
      exchange,
      lastActivity: new Date()
    });

    await conversation.save();

    res.status(201).json({ success: true, data: conversation });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/conversations
exports.getUserConversations = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const userObjectId = new mongoose.Types.ObjectId(userId);

    const conversations = await Conversation.aggregate([
      { $match: { participants: userObjectId } },
      { $sort: { lastActivity: -1 } },
      {
        $lookup: {
          from: 'messages',
          let: { conversationId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$conversationId', '$$conversationId'] },
                    { $eq: ['$softDelete', false] }
                  ]
                }
              }
            },
            { $sort: { date: -1 } },
            { $limit: 1 },
            { $project: { conversationId: 0, __v: 0 } }
          ],
          as: 'lastMessage'
        }
      },
      {
        $lookup: {
          from: 'messages',
          let: { conversationId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$conversationId', '$$conversationId'] },
                    { $eq: ['$softDelete', false] },
                    { $ne: ['$sender', userObjectId] },
                    { $eq: [{ $ifNull: ['$vu', '$lu'] }, false] }
                  ]
                }
              }
            },
            { $count: 'count' }
          ],
          as: 'unreadCount'
        }
      },
      {
        $addFields: {
          lastMessage: { $arrayElemAt: ['$lastMessage', 0] },
          unreadCount: { $ifNull: [{ $arrayElemAt: ['$unreadCount.count', 0] }, 0] }
        }
      },
      { $project: { __v: 0 } }
    ]);

    res.json({ success: true, data: conversations });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/conversations/:id/messages
exports.getConversationMessages = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    const conversation = await Conversation.findById(id).lean();
    if (!conversation) return next(new AppError('Conversation not found', 404));

    ensureParticipant(conversation, userId);

    const [messages, unreadCount] = await Promise.all([
      Message.find({ conversationId: id, softDelete: false }).sort({ date: 1 }).lean(),
      Message.countDocuments({
        conversationId: id,
        softDelete: false,
        sender: { $ne: userId },
        $or: [{ vu: false }, { vu: { $exists: false }, lu: false }]
      })
    ]);

    res.json({ success: true, data: messages, meta: { unreadCount } });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/conversations/:id/messages
// body: { contenu }
exports.sendMessage = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    const { contenu } = req.body;

    const conversation = await Conversation.findById(id);
    if (!conversation) return next(new AppError('Conversation not found', 404));

    ensureParticipant(conversation, userId);

    if (conversation.statut === 'bloquee') return next(new AppError('Conversation is blocked', 403));

    const otherParticipants = conversation.participants.filter((pid) => pid.toString() !== userId.toString());
    const blockedByOthers = await User.exists({ _id: { $in: otherParticipants }, blockedUsers: userId });
    if (blockedByOthers) return next(new AppError('You are blocked by a participant', 403));

    const blockedByUser = await User.exists({ _id: userId, blockedUsers: { $in: otherParticipants } });
    if (blockedByUser) return next(new AppError('You have blocked a participant', 403));

    const message = new Message({
      conversationId: id,
      sender: userId,
      contenu,
      lu: false,
      vu: false,
      date: new Date(),
      softDelete: false
    });

    await message.save();

    conversation.dernierMessage = message._id;
    conversation.lastActivity = message.date;
    await conversation.save();

    res.status(201).json({ success: true, data: message });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/conversations/:id/seen
exports.markConversationSeen = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    const conversation = await Conversation.findById(id).lean();
    if (!conversation) return next(new AppError('Conversation not found', 404));

    ensureParticipant(conversation, userId);

    const now = new Date();
    const result = await Message.updateMany(
      {
        conversationId: id,
        softDelete: false,
        sender: { $ne: userId },
        $or: [{ vu: { $ne: true } }, { vu: { $exists: false } }]
      },
      { $set: { vu: true, vuAt: now, lu: true } }
    );

    res.json({ success: true, data: { updated: result.modifiedCount || 0 } });
  } catch (err) {
    next(err);
  }
};
