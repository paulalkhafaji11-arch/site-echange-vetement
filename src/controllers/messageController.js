const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const AppError = require('../utils/AppError');

const ensureParticipant = (conversation, userId) => {
  const isParticipant = conversation.participants.some((id) => id.toString() === userId.toString());
  if (!isParticipant) throw new AppError('Access denied', 403);
};

// POST /api/v1/messages/:id/report
// body: { reason? }
exports.reportMessage = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;
    const { reason } = req.body;

    const message = await Message.findById(id);
    if (!message) return next(new AppError('Message not found', 404));

    const conversation = await Conversation.findById(message.conversationId).lean();
    if (!conversation) return next(new AppError('Conversation not found', 404));

    ensureParticipant(conversation, userId);

    const alreadyReported = (message.reports || []).some((report) => report.reportedBy.toString() === userId.toString());
    if (alreadyReported) return next(new AppError('Message already reported by you', 409));

    message.reports = message.reports || [];
    message.reports.push({ reportedBy: userId, reason });
    message.reported = true;
    await message.save();

    res.status(201).json({ success: true, data: message });
  } catch (err) {
    next(err);
  }
};
