const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversationController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createConversationSchema,
  sendMessageSchema,
  conversationIdParamsSchema
} = require('../validators/conversation');

router.post('/', auth, validate({ body: createConversationSchema }), conversationController.createConversation);
router.get('/', auth, conversationController.getUserConversations);
router.get(
  '/:id/messages',
  auth,
  validate({ params: conversationIdParamsSchema }),
  conversationController.getConversationMessages
);
router.post(
  '/:id/messages',
  auth,
  validate({ params: conversationIdParamsSchema, body: sendMessageSchema }),
  conversationController.sendMessage
);
router.patch(
  '/:id/seen',
  auth,
  validate({ params: conversationIdParamsSchema }),
  conversationController.markConversationSeen
);

module.exports = router;
