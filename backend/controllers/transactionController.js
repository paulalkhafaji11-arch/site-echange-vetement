const Transaction = require('../models/Transaction');
const Exchange = require('../models/Exchange');
const { sendResponse, sendPaginatedResponse, sendErrorResponse } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const { PAGINATION, TRANSACTION_STATUS } = require('../config/constants');

/**
 * Get Transaction
 * GET /api/v1/transactions/:id
 */
exports.getTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findById(req.params.id)
    .populate('exchange')
    .populate('payer', 'firstName lastName email')
    .populate('payee', 'firstName lastName email');

  if (!transaction) {
    return sendErrorResponse(res, 404, 'Transaction non trouvée');
  }

  // Check authorization
  if (transaction.payer.toString() !== req.user._id.toString() &&
      transaction.payee.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Non autorisé');
  }

  return sendResponse(res, 200, 'Transaction récupérée', transaction);
});

/**
 * List User Transactions
 * GET /api/v1/transactions
 */
exports.listTransactions = asyncHandler(async (req, res) => {
  const { page = 1, limit = PAGINATION.DEFAULT_LIMIT, status } = req.query;

  const skip = (page - 1) * limit;

  const filter = {
    $or: [
      { payer: req.user._id },
      { payee: req.user._id },
    ],
  };

  if (status) filter.status = status;

  const transactions = await Transaction.find(filter)
    .populate('exchange')
    .populate('payer', 'firstName lastName email')
    .populate('payee', 'firstName lastName email')
    .limit(limit)
    .skip(skip)
    .sort({ createdAt: -1 });

  const total = await Transaction.countDocuments(filter);

  return sendPaginatedResponse(res, 200, 'Transactions récupérées', transactions, {
    page,
    limit,
    total,
  });
});

/**
 * Get Transaction Statistics
 * GET /api/v1/transactions/stats
 */
exports.getTransactionStats = asyncHandler(async (req, res) => {
  const stats = await Transaction.aggregate([
    {
      $match: {
        $or: [
          { payer: req.user._id },
          { payee: req.user._id },
        ],
      },
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' },
      },
    },
  ]);

  const formattedStats = {
    totalBlocked: 0,
    totalReleased: 0,
    totalRefunded: 0,
    overall: {
      blockedAmount: 0,
      releasedAmount: 0,
      refundedAmount: 0,
    },
  };

  stats.forEach((stat) => {
    if (stat._id === TRANSACTION_STATUS.BLOCKED) {
      formattedStats.totalBlocked = stat.count;
      formattedStats.overall.blockedAmount = stat.totalAmount;
    } else if (stat._id === TRANSACTION_STATUS.RELEASED) {
      formattedStats.totalReleased = stat.count;
      formattedStats.overall.releasedAmount = stat.totalAmount;
    } else if (stat._id === TRANSACTION_STATUS.REFUNDED) {
      formattedStats.totalRefunded = stat.count;
      formattedStats.overall.refundedAmount = stat.totalAmount;
    }
  });

  return sendResponse(res, 200, 'Statistiques des transactions', formattedStats);
});

/**
 * Get Blocked Funds for User
 * GET /api/v1/transactions/blocked/funds
 */
exports.getBlockedFunds = asyncHandler(async (req, res) => {
  const blockedTransactions = await Transaction.find({
    $or: [
      { payer: req.user._id, status: TRANSACTION_STATUS.BLOCKED },
      { payee: req.user._id, status: TRANSACTION_STATUS.BLOCKED },
    ],
  });

  const totalBlocked = blockedTransactions.reduce((sum, t) => sum + t.amount, 0);

  return sendResponse(res, 200, 'Fonds bloqués récupérés', {
    totalBlocked,
    count: blockedTransactions.length,
    transactions: blockedTransactions,
  });
});

/**
 * Create Payment (for direct payments outside exchange)
 * POST /api/v1/transactions
 */
exports.createPayment = asyncHandler(async (req, res) => {
  const { exchangeId, amount, paymentMethod } = req.body;

  const exchange = await Exchange.findById(exchangeId);
  if (!exchange) {
    return sendErrorResponse(res, 404, 'Échange non trouvé');
  }

  // Verify user is involved
  if (exchange.requester.toString() !== req.user._id.toString() &&
      exchange.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Non autorisé');
  }

  const payee = exchange.requester.toString() === req.user._id.toString()
    ? exchange.owner
    : exchange.requester;

  const transaction = await Transaction.create({
    exchange: exchangeId,
    payer: req.user._id,
    payee,
    amount,
    paymentMethod,
    status: TRANSACTION_STATUS.PENDING,
  });

  await transaction.populate('payer payee');

  return sendResponse(res, 201, 'Paiement créé', transaction);
});

/**
 * Confirm Payment
 * POST /api/v1/transactions/:id/confirm
 */
exports.confirmPayment = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findById(req.params.id);

  if (!transaction) {
    return sendErrorResponse(res, 404, 'Transaction non trouvée');
  }

  if (transaction.payer.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Seul le payeur peut confirmer');
  }

  if (transaction.status !== TRANSACTION_STATUS.PENDING) {
    return sendErrorResponse(res, 400, 'Cette transaction ne peut pas être confirmée');
  }

  transaction.status = TRANSACTION_STATUS.BLOCKED;
  transaction.blockedAt = new Date();

  await transaction.save();
  await transaction.populate('payer payee');

  return sendResponse(res, 200, 'Paiement confirmé', transaction);
});

/**
 * Refund Transaction
 * POST /api/v1/transactions/:id/refund
 */
exports.refundTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findById(req.params.id);

  if (!transaction) {
    return sendErrorResponse(res, 404, 'Transaction non trouvée');
  }

  if (![TRANSACTION_STATUS.BLOCKED, TRANSACTION_STATUS.DISPUTED].includes(transaction.status)) {
    return sendErrorResponse(res, 400, 'Cette transaction ne peut pas être remboursée');
  }

  // Only payer or system admin can refund
  if (transaction.payer.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Non autorisé');
  }

  transaction.status = TRANSACTION_STATUS.REFUNDED;
  transaction.refundedAt = new Date();

  await transaction.save();
  await transaction.populate('payer payee');

  return sendResponse(res, 200, 'Transaction remboursée', transaction);
});

/**
 * Mark Transaction as Reviewed (for dispute resolution)
 * POST /api/v1/transactions/:id/review
 */
exports.markAsReviewed = asyncHandler(async (req, res) => {
  const { resolution } = req.body;
  const transaction = await Transaction.findById(req.params.id);

  if (!transaction) {
    return sendErrorResponse(res, 404, 'Transaction non trouvée');
  }

  if (transaction.status !== TRANSACTION_STATUS.DISPUTED) {
    return sendErrorResponse(res, 400, 'Cette transaction n\'est pas en litige');
  }

  transaction.status = TRANSACTION_STATUS.REVIEWED;
  transaction.note = resolution;

  await transaction.save();
  await transaction.populate('payer payee');

  return sendResponse(res, 200, 'Transaction marquée comme examinée', transaction);
});
