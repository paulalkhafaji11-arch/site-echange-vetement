const Exchange = require('../models/Exchange');
const AppError = require('../utils/AppError');

const AUTO_RELEASE_DAYS = parseInt(process.env.ESCROW_AUTO_RELEASE_DAYS || '7', 10);

const calculateAutoReleaseAt = (baseDate = new Date()) => {
  const base = baseDate instanceof Date ? baseDate : new Date(baseDate);
  return new Date(base.getTime() + AUTO_RELEASE_DAYS * 24 * 60 * 60 * 1000);
};

/**
 * Block funds in escrow when exchange is accepted
 */
exports.blockFunds = async (exchange, actor) => {
  if (!exchange.payment || exchange.payment.amount === 0) {
    return exchange; // No payment needed
  }

  if (exchange.escrow.status !== 'none') {
    throw new AppError('Funds already blocked or in dispute', 400);
  }

  // In production, call actual payment provider (Stripe, etc.)
  // For now, we simulate the block
  exchange.escrow.status = 'blocked';
  exchange.escrow.blockedAt = new Date();
  exchange.escrow.BlockedAmount = exchange.payment.amount;
  exchange.escrow.blockedCurrency = exchange.payment.currency;
  exchange.payment.status = 'blocked';

  exchange.logs.push({
    message: `Funds blocked: ${(exchange.payment.amount / 100).toFixed(2)}€`,
    actor
  });

  return exchange;
};

/**
 * Confirm receipt of items by one party
 */
exports.confirmReceipt = async (exchange, userId, actor) => {
  const isRequester = exchange.requester.toString() === userId.toString();
  const isOwner = exchange.owner.toString() === userId.toString();

  if (!isRequester && !isOwner) {
    throw new AppError('You are not part of this exchange', 403);
  }

  if (exchange.status !== 'accepted' && exchange.status !== 'shipped' && exchange.status !== 'shipped_by_both') {
    throw new AppError('Exchange must be accepted or shipped to confirm receipt', 400);
  }

  if (exchange.dispute.status === 'open') {
    throw new AppError('Receipt confirmation is blocked while a dispute is open', 400);
  }

  const hasBothTracking =
    exchange.shippingBy?.requester?.trackingNumber && exchange.shippingBy?.owner?.trackingNumber;
  if (!hasBothTracking) {
    throw new AppError('Both shipments must have tracking numbers to confirm receipt', 400);
  }

  // Mark confirmation
  if (isRequester) {
    if (exchange.escrow.requesterConfirmedReceipt) {
      throw new AppError('You have already confirmed receipt', 400);
    }
    exchange.escrow.requesterConfirmedReceipt = true;
    exchange.escrow.requesterConfirmedAt = new Date();
    exchange.logs.push({
      message: 'Requester confirmed receipt',
      actor
    });
  } else {
    if (exchange.escrow.ownerConfirmedReceipt) {
      throw new AppError('You have already confirmed receipt', 400);
    }
    exchange.escrow.ownerConfirmedReceipt = true;
    exchange.escrow.ownerConfirmedAt = new Date();
    exchange.logs.push({
      message: 'Owner confirmed receipt',
      actor
    });
  }

  // If both have confirmed, mark as completed and release funds
  if (exchange.escrow.requesterConfirmedReceipt && exchange.escrow.ownerConfirmedReceipt) {
    exchange = await exports.releaseFunds(exchange, actor);
    exchange.status = 'completed';
    exchange.statusHistory.push({
      status: 'completed',
      actor,
      metadata: { reason: 'both_confirmed_receipt' }
    });
  }

  return exchange;
};

/**
 * Schedule auto-release after delivery
 */
exports.scheduleAutoRelease = (exchange, deliveredAt = new Date(), actor = null) => {
  if (exchange.escrow.status !== 'blocked') {
    return exchange;
  }

  exchange.escrow.autoReleaseAt = calculateAutoReleaseAt(deliveredAt);
  exchange.logs.push({
    message: `Auto-release scheduled for ${exchange.escrow.autoReleaseAt.toISOString()}`,
    actor
  });

  return exchange;
};

/**
 * Auto-release funds when the deadline has passed
 */
exports.autoReleaseDueExchanges = async () => {
  const now = new Date();

  const dueExchanges = await Exchange.find({
    'escrow.status': 'blocked',
    'escrow.autoReleaseAt': { $lte: now },
    'escrow.autoReleasedAt': { $exists: false },
    'dispute.status': { $ne: 'open' }
  });

  let releasedCount = 0;

  for (const exchange of dueExchanges) {
    await exports.releaseFunds(exchange, null);
    exchange.escrow.autoReleasedAt = now;
    exchange.status = 'completed';
    exchange.statusHistory.push({
      status: 'completed',
      actor: null,
      metadata: { reason: 'auto_release' }
    });
    exchange.logs.push({
      message: 'Funds auto-released after delivery window',
      actor: null
    });
    await exchange.save();
    releasedCount += 1;
  }

  return releasedCount;
};

/**
 * Release funds from escrow
 */
exports.releaseFunds = async (exchange, actor) => {
  if (exchange.escrow.status !== 'blocked') {
    throw new AppError('No funds to release', 400);
  }

  // In production, call actual payment provider to release funds
  exchange.escrow.status = 'released';
  exchange.escrow.releasedAt = new Date();
  exchange.payment.status = 'completed';

  exchange.logs.push({
    message: `Funds released: ${(exchange.escrow.BlockedAmount / 100).toFixed(2)}€`,
    actor
  });

  return exchange;
};

/**
 * Open a dispute
 */
exports.openDispute = async (exchange, userId, reason, actor) => {
  const isRequester = exchange.requester.toString() === userId.toString();
  const isOwner = exchange.owner.toString() === userId.toString();

  if (!isRequester && !isOwner) {
    throw new AppError('You are not part of this exchange', 403);
  }

  if (exchange.dispute.status !== 'none') {
    throw new AppError('A dispute is already open for this exchange', 400);
  }

  if (!['pending', 'accepted', 'shipped', 'shipped_by_both'].includes(exchange.status)) {
    throw new AppError('Cannot open dispute at this stage', 400);
  }

  if (!reason || reason.trim().length < 10) {
    throw new AppError('Dispute reason must be at least 10 characters', 400);
  }

  exchange.dispute.status = 'open';
  exchange.dispute.openedBy = userId;
  exchange.dispute.openedAt = new Date();
  exchange.dispute.reason = reason;

  if (exchange.payment && exchange.payment.amount > 0 && exchange.escrow.status === 'none') {
    await exports.blockFunds(exchange, actor);
  }

  if (exchange.escrow.status === 'blocked') {
    exchange.escrow.status = 'disputed';
  }

  exchange.logs.push({
    message: `Dispute opened: ${reason}`,
    actor
  });

  return exchange;
};

/**
 * Resolve a dispute (admin/mediator action)
 */
exports.resolveDispute = async (exchange, resolution, actor, resolver) => {
  if (exchange.dispute.status !== 'open') {
    throw new AppError('No open dispute to resolve', 400);
  }

  if (!resolution || !['refund', 'release', 'split'].includes(resolution)) {
    throw new AppError('Invalid resolution type: refund, release, or split', 400);
  }

  exchange.dispute.status = 'resolved';
  exchange.dispute.resolution = resolution;
  exchange.dispute.resolvedAt = new Date();
  exchange.dispute.resolver = resolver;

  if (resolution === 'refund') {
    await exports.refundFunds(exchange, actor);
    exchange.dispute.status = 'refunded';
  } else if (resolution === 'release') {
    await exports.releaseFunds(exchange, actor);
  } else if (resolution === 'split') {
    // Split the amount between parties
    const halfAmount = Math.round(exchange.escrow.BlockedAmount / 2);
    exchange.escrow.status = 'released';
    exchange.escrow.releasedAt = new Date();
    exchange.payment.status = 'completed';
    exchange.logs.push({
      message: `Dispute resolved with 50/50 split: ${(halfAmount / 100).toFixed(2)}€ each`,
      actor
    });
  }

  return exchange;
};

/**
 * Refund blocked funds
 */
exports.refundFunds = async (exchange, actor) => {
  if (!['blocked', 'none'].includes(exchange.escrow.status)) {
    throw new AppError('Cannot refund - funds not blocked', 400);
  }

  // In production, call actual payment provider to refund
  exchange.escrow.status = 'refunded';
  exchange.payment.status = 'refunded';

  exchange.logs.push({
    message: `Funds refunded: ${(exchange.escrow.BlockedAmount / 100).toFixed(2)}€`,
    actor
  });

  return exchange;
};

/**
 * Get escrow status summary
 */
exports.getEscrowStatus = (exchange) => {
  const status = {
    isPaymentRequired: exchange.payment && exchange.payment.amount > 0,
    amount: exchange.payment?.amount || 0,
    currency: exchange.payment?.currency || 'EUR',
    escrowStatus: exchange.escrow.status,
    autoReleaseAt: exchange.escrow.autoReleaseAt,
    autoReleasedAt: exchange.escrow.autoReleasedAt,
    bothConfirmedReceipt: exchange.escrow.requesterConfirmedReceipt && exchange.escrow.ownerConfirmedReceipt,
    requesterConfirmed: exchange.escrow.requesterConfirmedReceipt,
    ownerConfirmed: exchange.escrow.ownerConfirmedReceipt,
    disputeOpen: exchange.dispute.status === 'open',
    canConfirmReceipt: exchange.status === 'shipped_by_both' && exchange.escrow.status === 'blocked',
    canOpenDispute: ['pending', 'accepted', 'shipped', 'shipped_by_both'].includes(exchange.status) && exchange.dispute.status === 'none'
  };

  return status;
};
