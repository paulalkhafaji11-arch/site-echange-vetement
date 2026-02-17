const express = require('express');
const messageController = require('../controllers/messageController');
const { authMiddleware } = require('../middlewares/auth');
const { validatePagination, validateObjectId, validateSendMessage } = require('../middlewares/validate');

const router = express.Router();

/**
 * Protected routes
 */
router.get('/conversations', authMiddleware, messageController.getConversations);
router.get('/unread/count', authMiddleware, messageController.getUnreadCount);
router.post('/', authMiddleware, validateSendMessage, messageController.sendMessage);
router.get('/:userId', authMiddleware, validateObjectId, validatePagination, messageController.getConversation);
router.patch('/:id/read', authMiddleware, validateObjectId, messageController.markAsRead);
router.patch('/read/all', authMiddleware, messageController.markAllAsRead);
router.delete('/:id', authMiddleware, validateObjectId, messageController.deleteMessage);

module.exports = router;
