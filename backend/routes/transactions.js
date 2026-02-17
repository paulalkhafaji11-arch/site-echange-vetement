const express = require('express');
const transactionController = require('../controllers/transactionController');
const { authMiddleware } = require('../middlewares/auth');
const { validatePagination, validateObjectId } = require('../middlewares/validate');

const router = express.Router();

/**
 * Protected routes
 */
router.get('/', authMiddleware, validatePagination, transactionController.listTransactions);
router.get('/stats', authMiddleware, transactionController.getTransactionStats);
router.get('/blocked/funds', authMiddleware, transactionController.getBlockedFunds);
router.get('/:id', authMiddleware, validateObjectId, transactionController.getTransaction);

router.post('/', authMiddleware, transactionController.createPayment);
router.post('/:id/confirm', authMiddleware, validateObjectId, transactionController.confirmPayment);
router.post('/:id/refund', authMiddleware, validateObjectId, transactionController.refundTransaction);
router.post('/:id/review', authMiddleware, validateObjectId, transactionController.markAsReviewed);

module.exports = router;
