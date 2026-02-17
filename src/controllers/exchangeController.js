const Exchange = require('../models/Exchange');
const Item = require('../models/Item');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const AppError = require('../utils/AppError');
const escrowService = require('../services/escrowService');
const paymentService = require('../services/paymentService');
const valueComparisonService = require('../services/valueComparisonService');

// GET /api/v1/exchanges
// Get exchanges for current user (as requester or owner)
// Query: status (optional)
exports.getExchanges = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { status } = req.query;

    let query = {
      $or: [
        { requester: userId },
        { owner: userId }
      ]
    };

    if (status) {
      query.status = status;
    }

    const exchanges = await Exchange.find(query)
      .populate({
        path: 'requester',
        select: 'name email avatar'
      })
      .populate({
        path: 'owner',
        select: 'name email avatar'
      })
      .populate({
        path: 'itemsRequested',
        select: 'titre images prix marque taille etat'
      })
      .populate({
        path: 'itemsOffered',
        select: 'titre images prix marque taille etat'
      })
      .sort('-createdAt')
      .lean();

    res.json({
      success: true,
      count: exchanges.length,
      data: exchanges
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/exchanges
// body: { owner, itemsRequested, itemsOffered }
exports.createExchange = async (req, res, next) => {
  try {
    const requester = req.user._id;
    const { owner, itemsRequested = [], itemsOffered = [], metadata, payment } = req.body;

    if (owner === requester.toString()) return next(new AppError('Cannot create exchange with yourself', 400));

    // Load items and validate ownership
    const requestedItems = await Item.find({ _id: { $in: itemsRequested } }).lean();
    if (requestedItems.length !== itemsRequested.length) return next(new AppError('One or more requested items not found', 404));
    // ensure all requested items belong to owner
    const invalidOwner = requestedItems.find((it) => it.owner.toString() !== owner);
    if (invalidOwner) return next(new AppError('Requested items must belong to the specified owner', 400));

    const offeredItems = await Item.find({ _id: { $in: itemsOffered } }).lean();
    if (offeredItems.length !== itemsOffered.length) return next(new AppError('One or more offered items not found', 404));
    // ensure all offered items belong to requester
    const invalidOfferedOwner = offeredItems.find((it) => it.owner.toString() !== requester.toString());
    if (invalidOfferedOwner) return next(new AppError('Offered items must belong to you', 400));

    // Prevent if any item is already engaged in an accepted exchange
    // Check requested items
    for (const itemId of itemsRequested) {
      const exists = await Exchange.exists({ status: 'accepted', $or: [{ itemsRequested: itemId }, { itemsOffered: itemId }] });
      if (exists) return next(new AppError('One of the requested items is already engaged in an accepted exchange', 409));
    }
    // Check offered items
    for (const itemId of itemsOffered) {
      const exists = await Exchange.exists({ status: 'accepted', $or: [{ itemsRequested: itemId }, { itemsOffered: itemId }] });
      if (exists) return next(new AppError('One of the offered items is already engaged in an accepted exchange', 409));
    }

    const requestedValue = valueComparisonService.calculateItemsValue(requestedItems);
    const offeredValue = valueComparisonService.calculateItemsValue(offeredItems);
    const valueComparison = valueComparisonService.compareValues(requestedValue, offeredValue);
    const combinedMetadata = {
      ...(metadata || {}),
      valueComparison
    };

    const exchange = new Exchange({ requester, owner, itemsRequested, itemsOffered, metadata: combinedMetadata, payment });
    await exchange.save();

    res.status(201).json({ success: true, data: exchange });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/exchanges/:id
// Get single exchange detail with full escrow info
exports.getExchange = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const exchange = await Exchange.findById(id)
      .populate({
        path: 'requester',
        select: 'name email avatar _id'
      })
      .populate({
        path: 'owner',
        select: 'name email avatar _id'
      })
      .populate({
        path: 'itemsRequested',
        select: 'titre images prix marque taille etat'
      })
      .populate({
        path: 'itemsOffered',
        select: 'titre images prix marque taille etat'
      });

    if (!exchange) return next(new AppError('Exchange not found', 404));

    // Check if user is part of this exchange
    const isRequester = exchange.requester._id.toString() === userId.toString();
    const isOwner = exchange.owner._id.toString() === userId.toString();
    if (!isRequester && !isOwner) {
      return next(new AppError('You are not authorized to view this exchange', 403));
    }

    const escrowStatus = escrowService.getEscrowStatus(exchange);

    res.json({
      success: true,
      data: exchange,
      escrowStatus
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/exchanges/:id/logs
// Get action history and conversation log for an exchange
exports.getExchangeLogs = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const exchange = await Exchange.findById(id).lean();
    if (!exchange) return next(new AppError('Exchange not found', 404));

    const isRequester = exchange.requester.toString() === userId.toString();
    const isOwner = exchange.owner.toString() === userId.toString();
    if (!isRequester && !isOwner) {
      return next(new AppError('You are not authorized to view this exchange', 403));
    }

    const conversation = await Conversation.findOne({ exchange: id }).lean();
    let messages = [];
    if (conversation) {
      messages = await Message.find({ conversationId: conversation._id, softDelete: false })
        .sort({ date: 1 })
        .populate({ path: 'sender', select: 'name avatar _id' })
        .lean();
    }

    res.json({
      success: true,
      data: {
        actionHistory: exchange.statusHistory || [],
        logs: exchange.logs || [],
        conversationId: conversation?._id || null,
        messages
      }
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/exchanges/:id/accept
// Owner accepts the exchange proposal
exports.acceptExchange = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const exchange = await Exchange.findById(id);
    if (!exchange) return next(new AppError('Exchange not found', 404));

    // Only owner can accept
    if (exchange.owner.toString() !== userId.toString()) {
      return next(new AppError('Only the owner can accept this exchange', 403));
    }

    if (exchange.status !== 'pending') {
      return next(new AppError('Exchange is not pending', 400));
    }

    // Update status
    exchange.status = 'accepted';
    exchange.statusHistory.push({
      status: 'accepted',
      actor: userId,
      metadata: { timestamp: new Date() }
    });

    // Block funds if payment is involved
    if (exchange.payment && exchange.payment.amount > 0) {
      if (!exchange.payment.providerPaymentId) {
        const providerName = process.env.PAYMENT_PROVIDER || 'none';
        if (providerName === 'none') {
          exchange.payment.provider = 'mock';
          exchange.payment.providerPaymentId = `mock_${exchange._id}_${Date.now()}`;
        } else {
          const payment = await paymentService.createPayment({
            amount: exchange.payment.amount,
            currency: exchange.payment.currency,
            metadata: { exchangeId: exchange._id.toString() }
          });
          exchange.payment.provider = providerName;
          exchange.payment.providerPaymentId = payment.id;
        }
      }
      await escrowService.blockFunds(exchange, userId);
    }

    exchange.logs.push({
      message: 'Exchange accepted',
      actor: userId
    });

    await exchange.save();

    const populated = await exchange.populate([
      { path: 'requester', select: 'name email avatar _id' },
      { path: 'owner', select: 'name email avatar _id' },
      { path: 'itemsRequested', select: 'titre images prix marque taille etat' },
      { path: 'itemsOffered', select: 'titre images prix marque taille etat' }
    ]);

    res.json({
      success: true,
      message: 'Exchange accepted',
      data: populated,
      escrowStatus: escrowService.getEscrowStatus(populated)
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/exchanges/:id/confirm-receipt
// Confirm receipt of items
exports.confirmReceipt = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const exchange = await Exchange.findById(id);
    if (!exchange) return next(new AppError('Exchange not found', 404));

    // Confirm receipt
    await escrowService.confirmReceipt(exchange, userId, userId);

    await exchange.save();

    const populated = await exchange.populate([
      { path: 'requester', select: 'name email avatar _id' },
      { path: 'owner', select: 'name email avatar _id' },
      { path: 'itemsRequested', select: 'titre images prix marque taille etat' },
      { path: 'itemsOffered', select: 'titre images prix marque taille etat' }
    ]);

    res.json({
      success: true,
      message: 'Receipt confirmed',
      data: populated,
      escrowStatus: escrowService.getEscrowStatus(populated)
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/exchanges/:id/dispute
// Open a dispute
exports.openDispute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const { reason } = req.body;

    if (!reason) {
      return next(new AppError('Dispute reason is required', 400));
    }

    const exchange = await Exchange.findById(id);
    if (!exchange) return next(new AppError('Exchange not found', 404));

    // Check authorization
    const isRequester = exchange.requester.toString() === userId.toString();
    const isOwner = exchange.owner.toString() === userId.toString();
    if (!isRequester && !isOwner) {
      return next(new AppError('You are not part of this exchange', 403));
    }

    // Open dispute
    await escrowService.openDispute(exchange, userId, reason, userId);

    await exchange.save();

    const populated = await exchange.populate([
      { path: 'requester', select: 'name email avatar _id' },
      { path: 'owner', select: 'name email avatar _id' }
    ]);

    res.json({
      success: true,
      message: 'Dispute opened',
      data: populated
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/exchanges/:id/dispute/resolve
// Admin only - resolve a dispute
exports.resolveDispute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { resolution } = req.body;
    const userId = req.user._id;

    // Check if user is admin (you'll need to add admin check middleware)
    // For now, we'll allow any authenticated user
    // TODO: Add admin authorization middleware

    if (!resolution) {
      return next(new AppError('Resolution type is required (refund, release, or split)', 400));
    }

    const exchange = await Exchange.findById(id);
    if (!exchange) return next(new AppError('Exchange not found', 404));

    // Resolve dispute
    await escrowService.resolveDispute(exchange, resolution, userId, userId);

    await exchange.save();

    const populated = await exchange.populate([
      { path: 'requester', select: 'name email avatar _id' },
      { path: 'owner', select: 'name email avatar _id' }
    ]);

    res.json({
      success: true,
      message: 'Dispute resolved',
      data: populated
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/exchanges/:id/refuse
// Owner refuses the exchange proposal
exports.refuseExchange = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const { reason } = req.body;

    const exchange = await Exchange.findById(id);
    if (!exchange) return next(new AppError('Exchange not found', 404));

    // Only owner can refuse
    if (exchange.owner.toString() !== userId.toString()) {
      return next(new AppError('Only the owner can refuse this exchange', 403));
    }

    if (exchange.status !== 'pending') {
      return next(new AppError('Exchange is not pending', 400));
    }

    exchange.status = 'refused';
    exchange.statusHistory.push({
      status: 'refused',
      actor: userId,
      metadata: { reason: reason || 'No reason provided' }
    });

    exchange.logs.push({
      message: `Exchange refused: ${reason || 'No reason'}`,
      actor: userId
    });

    await exchange.save();

    const populated = await exchange.populate([
      { path: 'requester', select: 'name email avatar _id' },
      { path: 'owner', select: 'name email avatar _id' }
    ]);

    res.json({
      success: true,
      message: 'Exchange refused',
      data: populated
    });
  } catch (err) {
    next(err);
  }
};
