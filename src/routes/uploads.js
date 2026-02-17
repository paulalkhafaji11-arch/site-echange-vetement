const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/uploadController');
const auth = require('../middleware/auth');
const { uploadItemImages, handleMulterError } = require('../middleware/upload');

router.post('/items', auth, uploadItemImages, uploadController.uploadItemImages);

router.use(handleMulterError);

module.exports = router;
