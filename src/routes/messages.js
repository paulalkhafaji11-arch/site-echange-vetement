const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { reportMessageSchema, messageIdParamsSchema } = require('../validators/message');

router.post(
  '/:id/report',
  auth,
  validate({ params: messageIdParamsSchema, body: reportMessageSchema }),
  messageController.reportMessage
);

module.exports = router;
