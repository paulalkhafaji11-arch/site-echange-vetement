const express = require('express');
const authController = require('../controllers/authController');
const { authMiddleware } = require('../middlewares/auth');
const { validateSignup, validateLogin, validateChangePassword } = require('../middlewares/validate');

const router = express.Router();

/**
 * Public routes
 */
router.post('/signup', validateSignup, authController.signup);
router.post('/login', validateLogin, authController.login);
router.post('/refresh-token', authController.refreshToken);

/**
 * Protected routes
 */
router.get('/me', authMiddleware, authController.getCurrentUser);
router.patch('/me', authMiddleware, authController.updateCurrentUser);
router.post('/change-password', authMiddleware, validateChangePassword, authController.changePassword);
router.post('/logout', authMiddleware, authController.logout);

module.exports = router;
