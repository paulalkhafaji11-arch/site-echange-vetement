const express = require('express');
const router = express.Router();
const badgeController = require('../controllers/badgeController');

router.get('/users/:id/badges', badgeController.getUserBadges);

module.exports = router;
