const SwapRequest = require('../models/SwapRequest');
const Item = require('../models/Item');
const User = require('../models/User');
const { sendResponse, sendPaginatedResponse, sendErrorResponse } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const { PAGINATION } = require('../config/constants');

/**
 * Create Swap Request
 * POST /api/v1/swap-requests
 */
exports.createSwapRequest = asyncHandler(async (req, res) => {
  const { itemOffered, itemRequested, message } = req.body;

  // Validate that user owns the offered item
  const offeredItem = await Item.findById(itemOffered);
  if (!offeredItem) {
    return sendErrorResponse(res, 404, "L'article offert n'existe pas");
  }

  if (offeredItem.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez offrir que vos propres articles');
  }

  if (!offeredItem.isActive || offeredItem.isSold) {
    return sendErrorResponse(res, 400, "L'article offert n'est plus disponible");
  }

  // Validate requested item
  const requestedItem = await Item.findById(itemRequested);
  if (!requestedItem) {
    return sendErrorResponse(res, 404, "L'article demandé n'existe pas");
  }

  if (!requestedItem.isActive || requestedItem.isSold) {
    return sendErrorResponse(res, 400, "L'article demandé n'est plus disponible");
  }

  if (!requestedItem.isExchangeable) {
    return sendErrorResponse(res, 400, "L'article demandé n'est pas échangeable");
  }

  // Cannot swap with yourself
  if (offeredItem.owner.toString() === requestedItem.owner.toString()) {
    return sendErrorResponse(res, 400, 'Vous ne pouvez pas échanger avec vous-même');
  }

  // Check for existing pending swap request
  const existingRequest = await SwapRequest.findOne({
    requester: req.user._id,
    itemOffered,
    itemRequested,
    status: 'pending',
  });

  if (existingRequest) {
    return sendErrorResponse(res, 409, 'Vous avez déjà une demande d\'échange en attente pour ces articles');
  }

  // Create swap request
  const swapRequest = await SwapRequest.create({
    requester: req.user._id,
    receiver: requestedItem.owner,
    itemOffered,
    itemRequested,
    message,
  });

  // Populate fields for response
  await swapRequest.populate([
    { path: 'requester', select: 'firstName lastName averageRating profileImage' },
    { path: 'receiver', select: 'firstName lastName averageRating profileImage' },
    { path: 'itemOffered', select: 'title images price brand size condition' },
    { path: 'itemRequested', select: 'title images price brand size condition' },
  ]);

  return sendResponse(res, 201, 'Demande d\'échange créée avec succès', swapRequest);
});

/**
 * Accept Swap Request
 * PATCH /api/v1/swap-requests/:id/accept
 */
exports.acceptSwapRequest = asyncHandler(async (req, res) => {
  const { responseMessage } = req.body;

  const swapRequest = await SwapRequest.findById(req.params.id)
    .populate('itemOffered')
    .populate('itemRequested');

  if (!swapRequest) {
    return sendErrorResponse(res, 404, 'Demande d\'échange non trouvée');
  }

  // Check authorization - only receiver can accept
  if (swapRequest.receiver.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez accepter que vos propres demandes');
  }

  // Check if already responded
  if (swapRequest.status !== 'pending') {
    return sendErrorResponse(res, 400, 'Cette demande a déjà été traitée');
  }

  // Verify items are still available
  if (!swapRequest.itemOffered.isActive || swapRequest.itemOffered.isSold) {
    return sendErrorResponse(res, 400, "L'article offert n'est plus disponible");
  }

  if (!swapRequest.itemRequested.isActive || swapRequest.itemRequested.isSold) {
    return sendErrorResponse(res, 400, "Votre article n'est plus disponible");
  }

  // Update swap request
  swapRequest.status = 'accepted';
  swapRequest.responseMessage = responseMessage;
  swapRequest.respondedAt = new Date();
  await swapRequest.save();

  // Mark both items as sold
  await Item.findByIdAndUpdate(swapRequest.itemOffered._id, { isSold: true });
  await Item.findByIdAndUpdate(swapRequest.itemRequested._id, { isSold: true });

  // Update user statistics
  await User.findByIdAndUpdate(
    swapRequest.requester,
    { $inc: { exchangesCount: 1 } }
  );
  await User.findByIdAndUpdate(
    swapRequest.receiver,
    { $inc: { exchangesCount: 1 } }
  );

  // Populate for response
  await swapRequest.populate([
    { path: 'requester', select: 'firstName lastName averageRating profileImage' },
    { path: 'receiver', select: 'firstName lastName averageRating profileImage' },
    { path: 'itemOffered', select: 'title images price brand size condition' },
    { path: 'itemRequested', select: 'title images price brand size condition' },
  ]);

  return sendResponse(res, 200, 'Demande d\'échange acceptée avec succès', swapRequest);
});

/**
 * Refuse Swap Request
 * PATCH /api/v1/swap-requests/:id/refuse
 */
exports.refuseSwapRequest = asyncHandler(async (req, res) => {
  const { responseMessage } = req.body;

  const swapRequest = await SwapRequest.findById(req.params.id);

  if (!swapRequest) {
    return sendErrorResponse(res, 404, 'Demande d\'échange non trouvée');
  }

  // Check authorization - only receiver can refuse
  if (swapRequest.receiver.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez refuser que vos propres demandes');
  }

  // Check if already responded
  if (swapRequest.status !== 'pending') {
    return sendErrorResponse(res, 400, 'Cette demande a déjà été traitée');
  }

  // Update swap request
  swapRequest.status = 'refused';
  swapRequest.responseMessage = responseMessage;
  swapRequest.respondedAt = new Date();
  await swapRequest.save();

  // Populate for response
  await swapRequest.populate([
    { path: 'requester', select: 'firstName lastName averageRating profileImage' },
    { path: 'receiver', select: 'firstName lastName averageRating profileImage' },
    { path: 'itemOffered', select: 'title images price brand size condition' },
    { path: 'itemRequested', select: 'title images price brand size condition' },
  ]);

  return sendResponse(res, 200, 'Demande d\'échange refusée', swapRequest);
});

/**
 * Get My Swap Requests (Sent & Received)
 * GET /api/v1/swap-requests/my-requests
 */
exports.getMySwapRequests = asyncHandler(async (req, res) => {
  const { page = 1, limit = PAGINATION.DEFAULT_LIMIT, type = 'all', status } = req.query;

  const skip = (page - 1) * limit;

  // Build query based on type
  let query = {};

  if (type === 'sent') {
    query.requester = req.user._id;
  } else if (type === 'received') {
    query.receiver = req.user._id;
  } else {
    // Both sent and received
    query.$or = [
      { requester: req.user._id },
      { receiver: req.user._id },
    ];
  }

  // Filter by status if provided
  if (status && ['pending', 'accepted', 'refused'].includes(status)) {
    query.status = status;
  }

  const swapRequests = await SwapRequest.find(query)
    .populate('requester', 'firstName lastName averageRating profileImage')
    .populate('receiver', 'firstName lastName averageRating profileImage')
    .populate('itemOffered', 'title images price brand size condition')
    .populate('itemRequested', 'title images price brand size condition')
    .limit(limit)
    .skip(skip)
    .sort({ createdAt: -1 });

  const total = await SwapRequest.countDocuments(query);

  return sendPaginatedResponse(res, 200, 'Demandes d\'échange récupérées', swapRequests, {
    page,
    limit,
    total,
  });
});

/**
 * Get Single Swap Request
 * GET /api/v1/swap-requests/:id
 */
exports.getSwapRequest = asyncHandler(async (req, res) => {
  const swapRequest = await SwapRequest.findById(req.params.id)
    .populate('requester', 'firstName lastName averageRating profileImage email')
    .populate('receiver', 'firstName lastName averageRating profileImage email')
    .populate('itemOffered', 'title description images price brand size condition category')
    .populate('itemRequested', 'title description images price brand size condition category');

  if (!swapRequest) {
    return sendErrorResponse(res, 404, 'Demande d\'échange non trouvée');
  }

  // Check authorization - only requester or receiver can view
  if (
    swapRequest.requester._id.toString() !== req.user._id.toString() &&
    swapRequest.receiver._id.toString() !== req.user._id.toString()
  ) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez voir que vos propres demandes');
  }

  return sendResponse(res, 200, 'Demande d\'échange récupérée', swapRequest);
});

/**
 * Cancel Swap Request
 * DELETE /api/v1/swap-requests/:id
 */
exports.cancelSwapRequest = asyncHandler(async (req, res) => {
  const swapRequest = await SwapRequest.findById(req.params.id);

  if (!swapRequest) {
    return sendErrorResponse(res, 404, 'Demande d\'échange non trouvée');
  }

  // Check authorization - only requester can cancel
  if (swapRequest.requester.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez annuler que vos propres demandes');
  }

  // Can only cancel pending requests
  if (swapRequest.status !== 'pending') {
    return sendErrorResponse(res, 400, 'Vous ne pouvez annuler que les demandes en attente');
  }

  await SwapRequest.findByIdAndDelete(req.params.id);

  return sendResponse(res, 200, 'Demande d\'échange annulée avec succès');
});

/**
 * Get Swap Requests for an Item
 * GET /api/v1/swap-requests/item/:itemId
 */
exports.getItemSwapRequests = asyncHandler(async (req, res) => {
  const { itemId } = req.params;

  // Verify item exists and user owns it
  const item = await Item.findById(itemId);
  if (!item) {
    return sendErrorResponse(res, 404, 'Article non trouvé');
  }

  if (item.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez voir que les demandes pour vos articles');
  }

  const swapRequests = await SwapRequest.find({
    itemRequested: itemId,
    status: 'pending',
  })
    .populate('requester', 'firstName lastName averageRating profileImage')
    .populate('itemOffered', 'title images price brand size condition')
    .sort({ createdAt: -1 });

  return sendResponse(res, 200, 'Demandes d\'échange pour cet article', swapRequests);
});
