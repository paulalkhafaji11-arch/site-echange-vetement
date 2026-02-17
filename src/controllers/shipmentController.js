const Shipment = require('../models/Shipment');
const Exchange = require('../models/Exchange');
const shipmentService = require('../services/shipmentService');
const escrowService = require('../services/escrowService');
const AppError = require('../utils/AppError');

const updateExchangeOnDelivered = async (shipment) => {
  const exchange = await Exchange.findById(shipment.exchange);
  if (!exchange) return;

  exchange.shipping.status = 'delivered';
  if (!shipment.isReturn && shipment.senderRole) {
    if (!exchange.shippingBy) {
      exchange.shippingBy = {};
    }
    exchange.shippingBy[shipment.senderRole] = {
      ...exchange.shippingBy[shipment.senderRole],
      status: 'delivered',
      deliveredAt: shipment.deliveredAt || new Date()
    };

    const bothDelivered = !!(exchange.shippingBy.requester?.deliveredAt && exchange.shippingBy.owner?.deliveredAt);
    if (bothDelivered) {
      escrowService.scheduleAutoRelease(exchange, shipment.deliveredAt || new Date(), null);
    }
  }

  await exchange.save();
};

/**
 * Create shipment and generate label
 * POST /api/v1/shipments
 */
exports.createShipment = async (req, res, next) => {
  try {
    const { exchangeId, from, to, package: packageData, carrier } = req.body;
    const userId = req.user.id;

    // Verify exchange exists and user is authorized
    const exchange = await Exchange.findById(exchangeId);
    if (!exchange) {
      return next(new AppError('Exchange not found', 404));
    }

    // Only owner or requester can create shipment
    if (exchange.owner.toString() !== userId && exchange.requester.toString() !== userId) {
      return next(new AppError('Not authorized to create shipment for this exchange', 403));
    }

    const senderRole = exchange.requester.toString() === userId ? 'requester' : 'owner';

    if (exchange.shippingBy && exchange.shippingBy[senderRole]?.trackingNumber) {
      return next(new AppError('You have already shipped your package for this exchange', 400));
    }

    // Validate required fields
    if (!from || !to) {
      return next(new AppError('Sender and recipient addresses are required', 400));
    }

    // Create shipment
    const shipment = await shipmentService.generateLabel({
      exchange: exchangeId,
      from,
      to,
      package: packageData,
      carrier: carrier || 'la_poste',
      senderRole
    });

    if (!shipment.trackingNumber) {
      return next(new AppError('Tracking number generation failed', 500));
    }

    // Update exchange with shipping reference
    exchange.shipping = {
      carrier: shipment.carrier,
      trackingNumber: shipment.trackingNumber,
      status: shipment.status,
      labelUrl: shipment.labelUrl,
      address: to.address
    };

    if (!exchange.shippingBy) {
      exchange.shippingBy = {};
    }

    exchange.shippingBy[senderRole] = {
      carrier: shipment.carrier,
      trackingNumber: shipment.trackingNumber,
      status: shipment.status,
      labelUrl: shipment.labelUrl,
      shippedAt: new Date()
    };

    const bothShipped = !!(exchange.shippingBy.requester?.trackingNumber && exchange.shippingBy.owner?.trackingNumber);
    const nextStatus = bothShipped ? 'shipped_by_both' : 'shipped';
    if (exchange.status !== nextStatus) {
      exchange.status = nextStatus;
      exchange.statusHistory.push({
        status: nextStatus,
        actor: userId,
        metadata: { trackingNumber: shipment.trackingNumber }
      });
    }
    
    // Add shipment to shipments array
    if (!exchange.shipments) {
      exchange.shipments = [];
    }
    exchange.shipments.push(shipment._id);
    
    await exchange.save();

    res.status(201).json({
      status: 'success',
      data: {
        shipment,
        trackingSummary: shipmentService.getStatusSummary(shipment)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get shipment details
 * GET /api/v1/shipments/:id
 */
exports.getShipment = async (req, res, next) => {
  try {
    const shipment = await shipmentService.getShipment(req.params.id);

    res.status(200).json({
      status: 'success',
      data: {
        shipment,
        trackingSummary: shipmentService.getStatusSummary(shipment)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get tracking details
 * GET /api/v1/shipments/:id/tracking
 */
exports.getTracking = async (req, res, next) => {
  try {
    const shipment = await shipmentService.getShipment(req.params.id);

    res.status(200).json({
      status: 'success',
      data: {
        trackingNumber: shipment.trackingNumber,
        carrier: shipment.carrier,
        trackingUrl: `https://track.example.com/?tracking=${shipment.trackingNumber}`,
        events: shipment.trackingEvents,
        summary: shipmentService.getStatusSummary(shipment)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get shipments for an exchange
 * GET /api/v1/exchanges/:exchangeId/shipments
 */
exports.getExchangeShipments = async (req, res, next) => {
  try {
    const exchange = await Exchange.findById(req.params.exchangeId);
    if (!exchange) {
      return next(new AppError('Exchange not found', 404));
    }

    const shipments = await shipmentService.getExchangeShipments(req.params.exchangeId);

    const shipmentsWithSummary = shipments.map((shipment) => ({
      shipment,
      trackingSummary: shipmentService.getStatusSummary(shipment)
    }));

    res.status(200).json({
      status: 'success',
      data: shipmentsWithSummary
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Simulate tracking updates (for testing/demo)
 * POST /api/v1/shipments/:id/simulate-tracking
 */
exports.simulateTracking = async (req, res, next) => {
  try {
    const shipment = await shipmentService.simulateTracking(req.params.id);

    res.status(200).json({
      status: 'success',
      message: 'Tracking simulation started. Updates will occur over time.',
      data: {
        shipment,
        trackingSummary: shipmentService.getStatusSummary(shipment)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update tracking (webhook from shipping provider)
 * POST /api/v1/shipments/:id/update-tracking
 */
exports.updateTracking = async (req, res, next) => {
  try {
    const { status, location, message, eventCode } = req.body;

    const shipment = await shipmentService.updateTracking(req.params.id, {
      status,
      location,
      message,
      eventCode,
      timestamp: new Date()
    });

    // Update exchange status if delivered
    if (status === 'delivered') {
      await updateExchangeOnDelivered(shipment);
    }

    res.status(200).json({
      status: 'success',
      data: {
        shipment,
        trackingSummary: shipmentService.getStatusSummary(shipment)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Handle tracking webhook (carrier callbacks)
 * POST /api/v1/shipments/webhooks/:carrier
 */
exports.handleWebhook = async (req, res, next) => {
  try {
    const { trackingNumber, status, location, message, eventCode, timestamp } = req.body;

    if (!trackingNumber || !status) {
      return next(new AppError('trackingNumber and status are required', 400));
    }

    const shipment = await shipmentService.updateTracking(trackingNumber, {
      status,
      location,
      message,
      eventCode,
      timestamp: timestamp ? new Date(timestamp) : new Date()
    });

    if (status === 'delivered') {
      await updateExchangeOnDelivered(shipment);
    }

    res.status(200).json({ status: 'success' });
  } catch (error) {
    next(error);
  }
};

/**
 * Create return shipment
 * POST /api/v1/shipments/:id/return
 */
exports.createReturnShipment = async (req, res, next) => {
  try {
    const { reason } = req.body;

    if (!reason || reason.trim().length < 10) {
      return next(new AppError('Return reason must be at least 10 characters', 400));
    }

    const returnShipment = await shipmentService.createReturnShipment(req.params.id, reason);

    res.status(201).json({
      status: 'success',
      data: {
        shipment: returnShipment,
        trackingSummary: shipmentService.getStatusSummary(returnShipment)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Cancel shipment
 * DELETE /api/v1/shipments/:id
 */
exports.cancelShipment = async (req, res, next) => {
  try {
    const { reason } = req.body;

    const shipment = await shipmentService.cancelShipment(req.params.id, reason || 'User cancelled');

    res.status(200).json({
      status: 'success',
      message: 'Shipment cancelled',
      data: shipment
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Download shipping label
 * GET /api/v1/shipments/:id/label
 */
exports.downloadLabel = async (req, res, next) => {
  try {
    const shipment = await shipmentService.getShipment(req.params.id);

    if (!shipment.labelUrl) {
      return next(new AppError('Label not yet generated', 400));
    }

    // In production, stream the actual PDF from storage service
    // For now, redirect to the label URL
    res.status(200).json({
      status: 'success',
      data: {
        labelUrl: shipment.labelUrl,
        trackingNumber: shipment.trackingNumber,
        carrier: shipment.carrier
      }
    });
  } catch (error) {
    next(error);
  }
};
