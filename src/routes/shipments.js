const express = require('express');
const shipmentController = require('../controllers/shipmentController');
const auth = require('../middleware/auth');

const router = express.Router();

// Webhook callback (no auth)
router.post('/webhooks/:carrier', shipmentController.handleWebhook);

// All shipment routes require authentication
router.use(auth);

// Create shipment and generate label
router.post('/', shipmentController.createShipment);

// Get shipment details
router.get('/:id', shipmentController.getShipment);

// Get tracking information
router.get('/:id/tracking', shipmentController.getTracking);

// Get shipments for an exchange
router.get('/exchange/:exchangeId', shipmentController.getExchangeShipments);

// Download label (PDF)
router.get('/:id/label', shipmentController.downloadLabel);

// Simulate tracking updates (for testing/demo)
router.post('/:id/simulate-tracking', shipmentController.simulateTracking);

// Update tracking (webhook from provider or manual update)
router.post('/:id/update-tracking', shipmentController.updateTracking);

// Create return shipment
router.post('/:id/return', shipmentController.createReturnShipment);

// Cancel shipment
router.delete('/:id', shipmentController.cancelShipment);

module.exports = router;
