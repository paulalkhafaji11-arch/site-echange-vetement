const express = require('express');
const itemController = require('../controllers/itemController');
const { authMiddleware } = require('../middlewares/auth');
const { validateCreateItem, validatePagination, validateObjectId } = require('../middlewares/validate');
const multer = require('multer');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || 5242880),
  },
});

/**
 * Public routes
 */
router.get('/', validatePagination, itemController.listItems);
router.get('/search', validatePagination, itemController.searchItems);
router.get('/:id', validateObjectId, itemController.getItem);
router.get('/user/:userId', validatePagination, itemController.getUserItems);

/**
 * Protected routes
 */
router.post(
  '/',
  authMiddleware,
  upload.array('images', 5),
  validateCreateItem,
  itemController.createItem
);

router.patch(
  '/:id',
  authMiddleware,
  validateObjectId,
  validateCreateItem,
  itemController.updateItem
);

router.delete(
  '/:id',
  authMiddleware,
  validateObjectId,
  itemController.deleteItem
);

module.exports = router;
