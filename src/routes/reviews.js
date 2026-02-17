const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createReviewSchema } = require('../validators/review');

// Create review
router.post('/', auth, validate({ body: createReviewSchema }), reviewController.createReview);

// Get reviews for a user
router.get('/user/:userId', reviewController.getUserReviews);

// Get reviews for an exchange
router.get('/exchange/:exchangeId', reviewController.getExchangeReviews);

// Get single review
router.get('/:id', reviewController.getReview);

// Delete review
router.delete('/:id', auth, reviewController.deleteReview);

module.exports = router;
