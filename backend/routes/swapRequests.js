const express = require('express');
const swapRequestController = require('../controllers/swapRequestController');
const { authMiddleware } = require('../middlewares/auth');
const { validateObjectId } = require('../middlewares/validate');

const router = express.Router();

/**
 * All routes require authentication
 */
router.use(authMiddleware);

/**
 * Swap Request Routes
 */

// Create a new swap request
router.post('/', swapRequestController.createSwapRequest);

// Get my swap requests (sent and received)
router.get('/my-requests', swapRequestController.getMySwapRequests);

// Get swap requests for a specific item (that I own)
router.get('/item/:itemId', validateObjectId, swapRequestController.getItemSwapRequests);

// Get a single swap request by ID
router.get('/:id', validateObjectId, swapRequestController.getSwapRequest);

// Accept a swap request
router.patch('/:id/accept', validateObjectId, swapRequestController.acceptSwapRequest);

// Refuse a swap request
router.patch('/:id/refuse', validateObjectId, swapRequestController.refuseSwapRequest);

// Cancel a swap request (only requester, only pending)
router.delete('/:id', validateObjectId, swapRequestController.cancelSwapRequest);

module.exports = router;
