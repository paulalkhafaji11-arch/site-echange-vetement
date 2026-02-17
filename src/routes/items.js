const express = require('express');
const router = express.Router();
const itemController = require('../controllers/itemController');
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { listQuerySchema } = require('../validators/item');
const jwtUtil = require('../utils/jwt');
const User = require('../models/User');

const ALLOWED_SIZES = [
	'XXS',
	'XS',
	'S',
	'M',
	'L',
	'XL',
	'XXL',
	'XXXL',
	'34',
	'36',
	'38',
	'40',
	'42',
	'44',
	'46',
	'48',
	'50',
	'TU'
];

const requireField = (frKey, enKey, label) =>
	body().custom((value, { req }) => {
		const v = req.body[frKey] ?? req.body[enKey];
		if (typeof v !== 'string' || !v.trim()) {
			throw new Error(`${label} is required`);
		}
		return true;
	});

const createItemValidators = [
	requireField('titre', 'title', 'titre'),
	requireField('description', 'description', 'description'),
	requireField('marque', 'brand', 'marque'),
	requireField('categorie', 'category', 'categorie'),
	requireField('taille', 'size', 'taille'),
	requireField('etat', 'condition', 'etat'),
	body().custom((value, { req }) => {
		const raw = req.body.prix ?? req.body.price;
		if (raw === undefined || raw === null || String(raw).trim() === '') {
			throw new Error('prix is required');
		}
		const num = Number(raw);
		if (Number.isNaN(num) || num < 0) {
			throw new Error('prix must be a non-negative number');
		}
		return true;
	}),
	body().custom((value, { req }) => {
		const raw = req.body.taille ?? req.body.size;
		if (typeof raw !== 'string') throw new Error('taille is required');
		if (!ALLOWED_SIZES.includes(raw)) throw new Error('taille is invalid');
		return true;
	}),
	body().custom((value, { req }) => {
		const raw = req.body.etat ?? req.body.condition;
		const allowed = ['neuf', 'tres_bon_etat', 'bon_etat', 'correct'];
		if (typeof raw !== 'string') throw new Error('etat is required');
		if (!allowed.includes(raw)) throw new Error('etat is invalid');
		return true;
	}),
	body('images')
		.notEmpty()
		.withMessage('images is required')
		.isArray({ min: 1, max: 5 })
		.withMessage('images must be an array with minimum 1 and maximum 5 items'),
	body('images.*').isURL().withMessage('each image must be a valid URL')
];

const jwtUtil = require('../utils/jwt');
const User = require('../models/User');

// Optional authentication middleware
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(); // No token, continue without auth
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwtUtil.verifyToken(token);
    const user = await User.findById(payload.sub);
    if (user) {
      req.user = user;
    }
    next();
  } catch (err) {
    // Invalid token, but continue anyway (optional auth)
    next();
  }
};

const handleValidation = (req, res, next) => {
	const errors = validationResult(req);
	if (!errors.isEmpty()) {
		const message = errors
			.array()
			.map((err) => err.msg)
			.join(', ');
		return res.status(400).json({ success: false, error: message });
	}
	return next();
};

router.get('/stats/filters', itemController.getFilterStats);
router.get('/', optionalAuth, validate({ query: listQuerySchema }), itemController.listItems);
router.get('/:id/matching-stats', itemController.getMatchingStats);
router.get('/:id/matching', itemController.getMatchingItems);
router.get('/:id', itemController.getItem);
router.post('/', auth, createItemValidators, handleValidation, itemController.createItem);
router.put('/:id', auth, itemController.updateItem);

module.exports = router;
