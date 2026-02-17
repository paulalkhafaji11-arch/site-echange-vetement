const express = require('express');
const userController = require('../controllers/userController');
const { authMiddleware } = require('../middlewares/auth');
const { validatePagination, validateObjectId } = require('../middlewares/validate');

const router = express.Router();

/**
 * Public routes
 */
router.get('/search', validatePagination, userController.searchUsers);
router.get('/top-rated', userController.getTopRatedUsers);
router.get('/:id', validateObjectId, userController.getUserProfile);
router.get('/:id/stats', validateObjectId, userController.getUserStats);

/**
 * Protected routes
 */
router.patch('/:id', authMiddleware, validateObjectId, userController.updateUserProfile);
router.delete('/:id', authMiddleware, validateObjectId, userController.deactivateAccount);

module.exports = router;
