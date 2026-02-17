const Item = require('../models/Item');
const User = require('../models/User');
const { sendResponse, sendPaginatedResponse, sendErrorResponse } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const { validateFileUpload, saveUploadedFile, deleteUploadedFile } = require('../utils/fileHandler');
const { PAGINATION } = require('../config/constants');
const path = require('path');

/**
 * Create Item
 * POST /api/v1/items
 */
exports.createItem = asyncHandler(async (req, res) => {
  const { title, description, brand, price, estimatedValue, category, condition, size, tags, isExchangeable } = req.body;

  // Process images if provided
  let images = [];
  if (req.files && req.files.length > 0) {
    if (req.files.length > 5) {
      return sendErrorResponse(res, 400, 'Maximum 5 images autorisées');
    }

    for (const file of req.files) {
      const validation = validateFileUpload(file);
      if (!validation.valid) {
        return sendErrorResponse(res, 400, validation.error);
      }

      const filename = saveUploadedFile(file, path.join(__dirname, '../uploads/items'));
      images.push(filename);
    }
  }

  const item = await Item.create({
    title,
    description,
    brand,
    price,
    estimatedValue: estimatedValue || price,
    category,
    condition,
    size,
    images,
    tags: tags ? tags.split(',').map((tag) => tag.trim()) : [],
    owner: req.user._id,
    isExchangeable,
  });

  // Update user items count
  await User.findByIdAndUpdate(
    req.user._id,
    { $inc: { itemsCount: 1 } }
  );

  return sendResponse(res, 201, 'Article créé avec succès', item);
});

/**
 * Get Item Details
 * GET /api/v1/items/:id
 */
exports.getItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id)
    .populate('owner', 'firstName lastName averageRating totalReviews');

  if (!item) {
    return sendErrorResponse(res, 404, 'Article non trouvé');
  }

  // Increment view count
  item.viewCount += 1;
  await item.save();

  return sendResponse(res, 200, 'Article récupéré avec succès', item);
});

/**
 * Update Item
 * PATCH /api/v1/items/:id
 */
exports.updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);

  if (!item) {
    return sendErrorResponse(res, 404, 'Article non trouvé');
  }

  // Check ownership
  if (item.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez modifier que vos articles');
  }

  // Check if item is sold
  if (item.isSold) {
    return sendErrorResponse(res, 400, 'Cet article a déjà été vendu');
  }

  const { title, description, brand, price, estimatedValue, category, condition, size, tags, isExchangeable } = req.body;

  // Update fields
  if (title) item.title = title;
  if (description) item.description = description;
  if (brand !== undefined) item.brand = brand;
  if (price) item.price = price;
  if (estimatedValue) item.estimatedValue = estimatedValue;
  if (category) item.category = category;
  if (condition) item.condition = condition;
  if (size) item.size = size;
  if (tags) item.tags = tags.split(',').map((tag) => tag.trim());
  if (isExchangeable !== undefined) item.isExchangeable = isExchangeable;

  await item.save();

  return sendResponse(res, 200, 'Article mis à jour avec succès', item);
});

/**
 * Delete Item
 * DELETE /api/v1/items/:id
 */
exports.deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);

  if (!item) {
    return sendErrorResponse(res, 404, 'Article non trouvé');
  }

  // Check ownership
  if (item.owner.toString() !== req.user._id.toString()) {
    return sendErrorResponse(res, 403, 'Vous ne pouvez supprimer que vos articles');
  }

  // Delete images
  if (item.images && item.images.length > 0) {
    for (const imageName of item.images) {
      deleteUploadedFile(imageName, path.join(__dirname, '../uploads/items'));
    }
  }

  await Item.findByIdAndDelete(req.params.id);

  // Decrement user items count
  await User.findByIdAndUpdate(
    req.user._id,
    { $inc: { itemsCount: -1 } }
  );

  return sendResponse(res, 200, 'Article supprimé avec succès');
});

/**
 * List Items (with filters and pagination)
 * GET /api/v1/items
 */
exports.listItems = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = PAGINATION.DEFAULT_LIMIT,
    category,
    condition,
    size,
    brand,
    minPrice,
    maxPrice,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    search,
  } = req.query;

  const skip = (page - 1) * limit;

  // Build filter
  const filter = {
    isActive: true,
    isSold: false,
  };

  if (category) filter.category = category;
  if (condition) filter.condition = condition;
  if (size) filter.size = size;
  if (brand) filter.brand = new RegExp(brand, 'i'); // Case-insensitive brand search
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = parseFloat(minPrice);
    if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
  }
  if (search) {
    filter.$text = { $search: search };
  }

  // Build sort
  const sort = {};
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

  const items = await Item.find(filter)
    .populate('owner', 'firstName lastName averageRating')
    .limit(limit)
    .skip(skip)
    .sort(sort);

  const total = await Item.countDocuments(filter);

  return sendPaginatedResponse(res, 200, 'Articles récupérés', items, {
    page,
    limit,
    total,
  });
});

/**
 * Get User Items
 * GET /api/v1/users/:userId/items
 */
exports.getUserItems = asyncHandler(async (req, res) => {
  const { page = 1, limit = PAGINATION.DEFAULT_LIMIT } = req.query;

  const skip = (page - 1) * limit;

  const items = await Item.find({
    owner: req.params.userId,
    isActive: true,
    isSold: false,
  })
    .limit(limit)
    .skip(skip)
    .sort({ createdAt: -1 });

  const total = await Item.countDocuments({
    owner: req.params.userId,
    isActive: true,
    isSold: false,
  });

  return sendPaginatedResponse(res, 200, 'Articles de l\'utilisateur récupérés', items, {
    page,
    limit,
    total,
  });
});

/**
 * Search Items
 * GET /api/v1/items/search
 */
exports.searchItems = asyncHandler(async (req, res) => {
  const { q, page = 1, limit = PAGINATION.DEFAULT_LIMIT } = req.query;

  if (!q || q.length < 2) {
    return sendErrorResponse(res, 400, 'Le terme de recherche doit contenir au moins 2 caractères');
  }

  const skip = (page - 1) * limit;

  const items = await Item.find(
    {
      $text: { $search: q },
      isActive: true,
      isSold: false,
    },
    { score: { $meta: 'textScore' } }
  )
    .sort({ score: { $meta: 'textScore' } })
    .limit(limit)
    .skip(skip);

  const total = await Item.countDocuments({
    $text: { $search: q },
    isActive: true,
    isSold: false,
  });

  return sendPaginatedResponse(res, 200, 'Articles trouvés', items, {
    page,
    limit,
    total,
  });
});
