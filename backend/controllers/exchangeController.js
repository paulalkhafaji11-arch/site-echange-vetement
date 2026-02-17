const Exchange = require('../models/Exchange');
const Item = require('../models/Item');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { sendResponse, sendPaginatedResponse, sendErrorResponse } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const { EXCHANGE_STATUS, PAGINATION, TRANSACTION_STATUS } = require('../config/constants');

/**
 * Calculate Value Comparison
 */
const calculateValueComparison = (requestedItems, offeredItems) => {
  const requestedValue = requestedItems.reduce((sum, item) => sum + (item.estimatedValue || item.price), 0);
  const offeredValue = offeredItems.reduce((sum, item) => sum + (item.estimatedValue || item.price), 0);
  const difference = requestedValue - offeredValue;

  // Seuil dynamique: max(5€, 10% de la valeur la plus basse)
  const minValue = Math.min(requestedValue, offeredValue);
  const threshold = Math.max(5, minValue * 0.1);

  let direction = 'even';
  let suggestedComplement = 0;

  if (Math.abs(difference) > threshold) {
    if (difference > 0) {
      direction = 'requester_pays_owner';
      suggestedComplement = difference;
    } else {
      direction = 'owner_pays_requester';
      suggestedComplement = Math.abs(difference);
    }
  }

  return {
    requestedValue: parseFloat(requestedValue.toFixed(2)),
    offeredValue: parseFloat(offeredValue.toFixed(2)),
    difference: parseFloat(difference.toFixed(2)),
    direction,
    suggestedComplement: parseFloat(suggestedComplement.toFixed(2)),
  };
};

/**
 * Create Exchange (Propose)
 * POST /api/v1/exchanges
 */
exports.createExchange = asyncHandler(async (req, res) => {
  const { ownerId, requestedItemIds, offeredItemIds, moneyAmount } = req.body;

  // Validate items exist
  const requestedItems = await Item.find({ _id: { $in: requestedItemIds } });
  const offeredItems = await Item.find({ _id: { $in: offeredItemIds } });

  if (requestedItems.length !== requestedItemIds.length) {
    return sendErrorResponse(res, 400, 'Un ou plusieurs articles demandés n\'existent pas');
  }

  if (offeredItems.length !== offeredItemIds.length) {
    return sendErrorResponse(res, 400, 'Un ou plusieurs articles offerts n\'existent pas');
  }

  // Check that requester owns offered items
  for (const item of offeredItems) {
    if (item.owner.toString() !== req.user._id.toString()) {
      return sendErrorResponse(res, 403, 'Vous ne pouvez proposer que vos articles');
    }
  }

  // Verify items are exchangeable
  for (const item of requestedItems) {
    if (!item.isExchangeable) {
      return sendErrorResponse(res, 400, 'Un ou plusieurs articles ne sont pas échangeables');
    }
  }

  // Calculate value comparison
  const valueComparison = calculateValueComparison(requestedItems, offeredItems);

  // Create exchange
  const exchange = await Exchange.create({
    requester: req.user._id,
    owner: ownerId,
    requestedItems: requestedItemIds,
    offeredItems: offeredItemIds,
    moneyAmount: moneyAmount || valueComparison.suggestedComplement,
    moneyPaidBy: moneyAmount ? (valueComparison.direction === 'requester_pays_owner' ? 'requester' : 'owner') : 'none',
    metadata: {
      valueComparison,
    },
    statusHistory: [
      {
        status: EXCHANGE_STATUS.PENDING,
        changedBy: req.user._id,
      },
    ],
  });

  await exchange.populate('requester owner requestedItems offeredItems');

  return sendResponse(res, 201, 'Proposition d\'échange créée', exchange);
});

/**
 * Accept Exchange
 * POST /api/v1/exchanges/:id/accept
 */
exports.acceptExchange = asyncHandler(async (req, res) => {
  const exchange = await Exchange.findById(req.params.id);

  if (!exchange) {
    return sendErrorResponse(res, 404, 'Échange non trouvé');
  }

  if (exchange.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Seul le propriétaire peut accepter cet échange');
  }

  if (exchange.status !== EXCHANGE_STATUS.PENDING) {
    return sendErrorResponse(res, 400, 'Cet échange ne peut plus être accepté');
  }

  // Create transaction if money is involved
  if (exchange.moneyAmount > 0) {
    const payer = exchange.moneyPaidBy === 'requester' ? exchange.requester : exchange.owner;
    const payee = exchange.moneyPaidBy === 'requester' ? exchange.owner : exchange.requester;

    await Transaction.create({
      exchange: exchange._id,
      payer,
      payee,
      amount: exchange.moneyAmount,
      status: TRANSACTION_STATUS.BLOCKED,
      blockedAt: new Date(),
    });
  }

  // Update exchange
  exchange.status = EXCHANGE_STATUS.ACCEPTED;
  exchange.escrow.status = 'blocked';
  exchange.escrow.blockedAt = new Date();
  if (exchange.moneyAmount > 0) {
    exchange.escrow.blockedAmount = exchange.moneyAmount;
  }

  exchange.statusHistory.push({
    status: EXCHANGE_STATUS.ACCEPTED,
    changedBy: req.user._id,
  });

  exchange.logs.push({
    action: 'ACCEPTED',
    description: 'Échange accepté',
    actor: req.user._id,
  });

  await exchange.save();
  await exchange.populate('requester owner requestedItems offeredItems');

  return sendResponse(res, 200, 'Échange accepté', exchange);
});

/**
 * Create Shipment for Exchange
 * POST /api/v1/exchanges/:id/shipment
 */
exports.createShipment = asyncHandler(async (req, res) => {
  const { trackingNumber } = req.body;
  const exchange = await Exchange.findById(req.params.id);

  if (!exchange) {
    return sendErrorResponse(res, 404, 'Échange non trouvé');
  }

  if (exchange.status !== EXCHANGE_STATUS.ACCEPTED) {
    return sendErrorResponse(res, 400, 'Cet échange n\'a pas été accepté');
  }

  // Determine if requester or owner
  let isRequester = false;
  if (exchange.requester.toString() === req.user._id.toString()) {
    isRequester = true;
  } else if (exchange.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous n\'êtes pas impliqué dans cet échange');
  }

  // Check if already shipped
  const shippingField = isRequester ? 'requester' : 'owner';
  if (exchange.shippingBy[shippingField].trackingNumber) {
    return sendErrorResponse(res, 400, 'Vous avez déjà envoyé votre colis');
  }

  // Update shipping
  exchange.shippingBy[shippingField].trackingNumber = trackingNumber;

  // Check if both have shipped
  if (exchange.shippingBy.requester.trackingNumber && exchange.shippingBy.owner.trackingNumber) {
    exchange.status = EXCHANGE_STATUS.BOTH_SHIPPED;

    exchange.statusHistory.push({
      status: EXCHANGE_STATUS.BOTH_SHIPPED,
      changedBy: req.user._id,
    });
  }

  exchange.logs.push({
    action: 'SHIPMENT_CREATED',
    description: `Colis expédié par ${isRequester ? 'le demandeur' : 'le propriétaire'}`,
    actor: req.user._id,
    data: { trackingNumber },
  });

  await exchange.save();
  await exchange.populate('requester owner requestedItems offeredItems');

  return sendResponse(res, 200, 'Colis marqué comme expédié', exchange);
});

/**
 * Confirm Receipt
 * POST /api/v1/exchanges/:id/confirm-receipt
 */
exports.confirmReceipt = asyncHandler(async (req, res) => {
  const exchange = await Exchange.findById(req.params.id);

  if (!exchange) {
    return sendErrorResponse(res, 404, 'Échange non trouvé');
  }

  // Check if dispute is open
  if (exchange.dispute && exchange.dispute.status === 'open') {
    return sendErrorResponse(res, 400, 'Cet échange est en litige, vous ne pouvez pas confirmer la réception');
  }

  // Determine if requester or owner
  let isRequester = false;
  if (exchange.requester.toString() === req.user._id.toString()) {
    isRequester = true;
  } else if (exchange.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous n\'êtes pas impliqué dans cet échange');
  }

  const shippingField = isRequester ? 'requester' : 'owner';

  // Check if items have been delivered
  if (!exchange.shippingBy[shippingField].trackingNumber) {
    return sendErrorResponse(res, 400, 'Vous devez d\'abord expédier vos articles');
  }

  exchange.shippingBy[shippingField].confirmed = true;

  // If both confirmed, complete exchange
  if (exchange.shippingBy.requester.confirmed && exchange.shippingBy.owner.confirmed) {
    exchange.status = EXCHANGE_STATUS.COMPLETED;
    exchange.completedAt = new Date();

    // Release escrow
    if (exchange.escrow.status === 'blocked') {
      exchange.escrow.status = 'released';
      exchange.escrow.releasedAt = new Date();

      // Update transaction
      if (exchange.moneyAmount > 0) {
        await Transaction.findOneAndUpdate(
          { exchange: exchange._id },
          { status: TRANSACTION_STATUS.RELEASED, releasedAt: new Date() }
        );
      }
    }

    // Increment exchangeCount for both users
    await User.findByIdAndUpdate(exchange.requester, { $inc: { exchangesCount: 1 } });
    await User.findByIdAndUpdate(exchange.owner, { $inc: { exchangesCount: 1 } });

    exchange.statusHistory.push({
      status: EXCHANGE_STATUS.COMPLETED,
      changedBy: req.user._id,
    });
  }

  exchange.logs.push({
    action: 'RECEIPT_CONFIRMED',
    description: `Réception confirmée par ${isRequester ? 'le demandeur' : 'le propriétaire'}`,
    actor: req.user._id,
  });

  await exchange.save();
  await exchange.populate('requester owner requestedItems offeredItems');

  return sendResponse(res, 200, 'Réception confirmée', exchange);
});

/**
 * Open Dispute
 * POST /api/v1/exchanges/:id/dispute
 */
exports.openDispute = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const exchange = await Exchange.findById(req.params.id);

  if (!exchange) {
    return sendErrorResponse(res, 404, 'Échange non trouvé');
  }

  if (exchange.requester.toString() !== req.user._id.toString() &&
      exchange.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous n\'êtes pas impliqué dans cet échange');
  }

  if (exchange.dispute && exchange.dispute.status === 'open') {
    return sendErrorResponse(res, 400, 'Un litige est déjà ouvert pour cet échange');
  }

  exchange.dispute = {
    opened: true,
    openedBy: req.user._id,
    openedAt: new Date(),
    reason,
    status: 'open',
  };

  exchange.status = EXCHANGE_STATUS.DISPUTE;
  exchange.escrow.status = 'disputed';
  exchange.escrow.disputedAt = new Date();

  exchange.statusHistory.push({
    status: EXCHANGE_STATUS.DISPUTE,
    changedBy: req.user._id,
  });

  exchange.logs.push({
    action: 'DISPUTE_OPENED',
    description: 'Litige ouvert',
    actor: req.user._id,
    data: { reason },
  });

  await exchange.save();
  await exchange.populate('requester owner requestedItems offeredItems');

  return sendResponse(res, 200, 'Litige ouvert', exchange);
});

/**
 * Get Exchange Details
 * GET /api/v1/exchanges/:id
 */
exports.getExchange = asyncHandler(async (req, res) => {
  const exchange = await Exchange.findById(req.params.id)
    .populate('requester owner requestedItems offeredItems');

  if (!exchange) {
    return sendErrorResponse(res, 404, 'Échange non trouvé');
  }

  return sendResponse(res, 200, 'Échange récupéré', exchange);
});

/**
 * List User Exchanges
 * GET /api/v1/exchanges
 */
exports.listExchanges = asyncHandler(async (req, res) => {
  const { page = 1, limit = PAGINATION.DEFAULT_LIMIT, status } = req.query;

  const skip = (page - 1) * limit;

  const filter = {
    $or: [
      { requester: req.user._id },
      { owner: req.user._id },
    ],
  };

  if (status) filter.status = status;

  const exchanges = await Exchange.find(filter)
    .populate('requester owner requestedItems offeredItems')
    .limit(limit)
    .skip(skip)
    .sort({ createdAt: -1 });

  const total = await Exchange.countDocuments(filter);

  return sendPaginatedResponse(res, 200, 'Échanges récupérés', exchanges, {
    page,
    limit,
    total,
  });
});

/**
 * Cancel Exchange
 * DELETE /api/v1/exchanges/:id
 */
exports.cancelExchange = asyncHandler(async (req, res) => {
  const exchange = await Exchange.findById(req.params.id);

  if (!exchange) {
    return sendErrorResponse(res, 404, 'Échange non trouvé');
  }

  if (exchange.status !== EXCHANGE_STATUS.PENDING && exchange.status !== EXCHANGE_STATUS.ACCEPTED) {
    return sendErrorResponse(res, 400, 'Cet échange ne peut pas être annulé');
  }

  if (exchange.requester.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Seul le demandeur peut annuler');
  }

  exchange.status = EXCHANGE_STATUS.CANCELLED;
  exchange.cancelledAt = new Date();

  // Refund if needed
  if (exchange.escrow.status === 'blocked') {
    exchange.escrow.status = 'refunded';
  }

  exchange.statusHistory.push({
    status: EXCHANGE_STATUS.CANCELLED,
    changedBy: req.user._id,
  });

  await exchange.save();

  return sendResponse(res, 200, 'Échange annulé');
});
