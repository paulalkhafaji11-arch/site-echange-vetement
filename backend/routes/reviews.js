const express = require('express');
const reviewController = require('../controllers/reviewController');
const { authMiddleware } = require('../middlewares/auth');
const { validateCreateReview, validatePagination, validateObjectId } = require('../middlewares/validate');

const router = express.Router();

/**
 * Public routes
 */
router.get('/recent', reviewController.getRecentReviews);
router.get('/user/:userId', validatePagination, reviewController.getUserReviews);
router.get('/user/:userId/stats', validateObjectId, reviewController.getReviewStats);
router.get('/:id', validateObjectId, reviewController.getReview);

/**
 * Protected routes
 */
router.post('/', authMiddleware, validateCreateReview, reviewController.createReview);
router.patch('/:id', authMiddleware, validateObjectId, validateCreateReview, reviewController.updateReview);
router.delete('/:id', authMiddleware, validateObjectId, reviewController.deleteReview);

module.exports = router;
