const User = require('../models/User');
const AppError = require('../utils/AppError');

// POST /api/v1/users/:id/block
exports.blockUser = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    if (userId.toString() === id) return next(new AppError('You cannot block yourself', 400));

    const exists = await User.exists({ _id: id });
    if (!exists) return next(new AppError('User not found', 404));

    await User.updateOne({ _id: userId }, { $addToSet: { blockedUsers: id } });

    res.json({ success: true, data: { blockedUserId: id } });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/users/:id/block
exports.unblockUser = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    await User.updateOne({ _id: userId }, { $pull: { blockedUsers: id } });

    res.json({ success: true, data: { unblockedUserId: id } });
  } catch (err) {
    next(err);
  }
};
