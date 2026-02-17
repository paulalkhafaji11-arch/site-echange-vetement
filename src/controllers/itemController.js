const Item = require('../models/Item');
const matchingService = require('../services/matchingService');
const AppError = require('../utils/AppError');

// GET /api/v1/items/filter-stats
// Get available filter options
exports.getFilterStats = async (req, res, next) => {
  try {
    const stats = await Promise.all([
      Item.distinct('marque', { isPublished: true }),
      Item.distinct('taille', { isPublished: true }),
      Item.distinct('etat', { isPublished: true })
    ]).then(([brands, sizes, conditions]) => ({
      brands: brands.sort(),
      sizes: sizes.sort(),
      conditions: conditions.map(cond => ({ value: cond, label: cond }))
    }));

    res.json({
      success: true,
      data: stats
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/items
// Supports: q (text), marque, categorie, taille, etat, statut, disponibleEchange, proprietaire, minPrix, maxPrix, page, limit, sort
exports.listItems = async (req, res, next) => {
  try {
    const {
      q,
      marque,
      categorie,
      taille,
      etat,
      statut,
      disponibleEchange,
      proprietaire,
      minPrix,
      maxPrix,
      page = 1,
      limit = 20,
      sort = 'createdAt:desc'
    } = req.query;
    const filter = { isPublished: true };

    if (marque) filter.marque = marque;
    if (categorie) filter.categorie = categorie;
    if (taille) filter.taille = taille;
    if (etat) filter.etat = etat;
    if (statut) filter.statut = statut;
    if (typeof disponibleEchange !== 'undefined') filter.disponibleEchange = disponibleEchange === 'true';
    if (proprietaire === 'me' && req.user) {
      filter.owner = req.user._id;
    } else if (proprietaire) {
      filter.owner = proprietaire;
    }
    if (minPrix || maxPrix) {
      filter.prix = {};
      if (minPrix) filter.prix.$gte = Number(minPrix);
      if (maxPrix) filter.prix.$lte = Number(maxPrix);
    }

    let query = Item.find(filter);

    // text search
    if (q) {
      query = Item.find(
        { $text: { $search: q }, ...filter },
        { score: { $meta: 'textScore' } }
      ).sort({ score: { $meta: 'textScore' } });
    } else if (sort) {
      // basic sort param e.g. sort=prix:asc or sort=createdAt:desc
      const [field, dir] = sort.split(':');
      const validFields = ['createdAt', 'prix', 'titre', 'marque'];
      const field2use = validFields.includes(field) ? field : 'createdAt';
      const order = dir === 'asc' ? 1 : -1;
      query = query.sort({ [field2use]: order });
    } else {
      query = query.sort({ createdAt: -1 });
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const lim = Math.min(100, Number(limit) || 20);

    const total = await Item.countDocuments(filter);
    const items = await query.skip((pageNum - 1) * lim).limit(lim).populate('owner', 'name avatar rating').lean();

    res.json({
      success: true,
      data: items,
      meta: { total, page: pageNum, limit: lim, pages: Math.ceil(total / lim) }
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/items/:id
exports.getItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id)
      .populate('owner', 'name avatar rating')
      .lean();

    if (!item) {
      return res.status(404).json({ success: false, error: 'Item not found' });
    }

    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/items
exports.createItem = async (req, res, next) => {
  try {
    const data = {
      owner: req.user._id,
      titre: req.body.titre ?? req.body.title,
      description: req.body.description,
      marque: req.body.marque ?? req.body.brand,
      categorie: req.body.categorie ?? req.body.category,
      taille: req.body.taille ?? req.body.size,
      etat: req.body.etat ?? req.body.condition,
      prix: Number(req.body.prix ?? req.body.price),
      valeurEchange: req.body.valeurEchange,
      disponibleEchange: req.body.disponibleEchange,
      images: req.body.images || [],
      statut: req.body.statut,
      metadata: req.body.metadata
    };

    const item = await Item.create(data);

    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/items/:id
exports.updateItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, error: 'Item not found' });
    }

    // Check authorization - only owner can update
    if (item.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to update this item' });
    }

    // Update allowed fields
    const allowedFields = [
      'titre',
      'title',
      'description',
      'marque',
      'brand',
      'categorie',
      'category',
      'taille',
      'size',
      'etat',
      'condition',
      'prix',
      'price',
      'valeurEchange',
      'disponibleEchange',
      'images',
      'statut'
    ];

    const updateData = {};
    allowedFields.forEach((field) => {
      if (req.body.hasOwnProperty(field)) {
        updateData[field] = req.body[field];
      }
    });

    // Map shorthand fields to French fields
    if (updateData.title && !updateData.titre) updateData.titre = updateData.title;
    if (updateData.brand && !updateData.marque) updateData.marque = updateData.brand;
    if (updateData.category && !updateData.categorie) updateData.categorie = updateData.category;
    if (updateData.size && !updateData.taille) updateData.taille = updateData.size;
    if (updateData.condition && !updateData.etat) updateData.etat = updateData.condition;
    if (updateData.price && !updateData.prix) updateData.prix = Number(updateData.price);

    // Handle numeric fields
    if (updateData.prix) updateData.prix = Number(updateData.prix);
    if (updateData.valeurEchange) updateData.valeurEchange = Number(updateData.valeurEchange);

    const updatedItem = await Item.findByIdAndUpdate(req.params.id, updateData, { new: true });

    res.json({ success: true, data: updatedItem });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/items/:id/matching
// Find matching items for exchange
exports.getMatchingItems = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { maxDistance = 30, limit = 6 } = req.query;

    const item = await Item.findById(id);
    if (!item) {
      return next(new AppError('Item not found', 404));
    }

    const matches = await matchingService.findMatches(item, {
      maxDistance: parseInt(maxDistance) || 30,
      limit: Math.min(parseInt(limit) || 6, 20),
      excludeOwner: true
    });

    res.status(200).json({
      status: 'success',
      data: matches
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/items/:id/matching-stats
// Get matching statistics for an item
exports.getMatchingStats = async (req, res, next) => {
  try {
    const { id } = req.params;

    const stats = await matchingService.getMatchingStats(id);

    if (!stats) {
      return next(new AppError('Item not found', 404));
    }

    res.status(200).json({
      status: 'success',
      data: stats
    });
  } catch (err) {
    next(err);
  }
};
