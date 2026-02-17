const express = require('express');
const exchangeController = require('../controllers/exchangeController');
const messageController = require('../controllers/messageController');
const { authMiddleware } = require('../middlewares/auth');
const { validateCreateExchange, validatePagination, validateObjectId, validateSendMessage } = require('../middlewares/validate');

const router = express.Router();

/**
 * Exchange routes
 */

// Protected routes
router.post('/', authMiddleware, validateCreateExchange, exchangeController.createExchange);
router.get('/', authMiddleware, validatePagination, exchangeController.listExchanges);
router.get('/:id', authMiddleware, validateObjectId, exchangeController.getExchange);
router.post('/:id/accept', authMiddleware, validateObjectId, exchangeController.acceptExchange);
router.post('/:id/shipment', authMiddleware, validateObjectId, exchangeController.createShipment);
router.post('/:id/confirm-receipt', authMiddleware, validateObjectId, exchangeController.confirmReceipt);
router.post('/:id/dispute', authMiddleware, validateObjectId, exchangeController.openDispute);
router.delete('/:id', authMiddleware, validateObjectId, exchangeController.cancelExchange);

/**
 * Messages routes (scoped under exchange)
 */
router.get('/:exchangeId/messages', authMiddleware, validateObjectId, validatePagination, messageController.getExchangeMessages);
router.post('/:exchangeId/messages', authMiddleware, validateObjectId, validateSendMessage, messageController.sendMessage);

module.exports = router;
