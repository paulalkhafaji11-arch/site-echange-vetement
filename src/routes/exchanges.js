const express = require('express');
const router = express.Router();
const exchangeController = require('../controllers/exchangeController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createExchangeSchema } = require('../validators/exchange');

router.get('/', auth, exchangeController.getExchanges);
router.get('/:id', auth, exchangeController.getExchange);
router.get('/:id/logs', auth, exchangeController.getExchangeLogs);
router.post('/', auth, validate({ body: createExchangeSchema }), exchangeController.createExchange);

// Accept/Reject exchange
router.post('/:id/accept', auth, exchangeController.acceptExchange);
router.post('/:id/refuse', auth, exchangeController.refuseExchange);

// Escrow & Receipt confirmation
router.post('/:id/confirm-receipt', auth, exchangeController.confirmReceipt);

// Dispute management
router.post('/:id/dispute', auth, exchangeController.openDispute);
router.patch('/:id/dispute/resolve', auth, exchangeController.resolveDispute);

module.exports = router;
