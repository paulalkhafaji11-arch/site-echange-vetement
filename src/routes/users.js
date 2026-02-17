const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { userIdParamsSchema } = require('../validators/user');
const matchingService = require('../services/matchingService');

router.post('/:id/block', auth, validate({ params: userIdParamsSchema }), userController.blockUser);
router.delete('/:id/block', auth, validate({ params: userIdParamsSchema }), userController.unblockUser);

// Get recommended exchanges for authenticated user
router.get('/me/recommended-exchanges', auth, async (req, res, next) => {
  try {
    const { limit = 6 } = req.query;
    const recommendations = await matchingService.getRecommendedExchangesForUser(
      req.user._id,
      Math.min(parseInt(limit) || 6, 20)
    );

    res.status(200).json({
      status: 'success',
      data: recommendations
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
