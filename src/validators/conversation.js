const Joi = require('joi');

const createConversationSchema = Joi.object({
  participants: Joi.array().items(Joi.string().hex().length(24)).min(1).required(),
  item: Joi.string().hex().length(24).optional(),
  exchange: Joi.string().hex().length(24).optional()
});

const sendMessageSchema = Joi.object({
  contenu: Joi.string().min(1).max(2000).required()
});

const conversationIdParamsSchema = Joi.object({
  id: Joi.string().hex().length(24).required()
});

module.exports = {
  createConversationSchema,
  sendMessageSchema,
  conversationIdParamsSchema
};
