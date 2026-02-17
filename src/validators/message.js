const Joi = require('joi');

const reportMessageSchema = Joi.object({
  reason: Joi.string().max(500).optional()
});

const messageIdParamsSchema = Joi.object({
  id: Joi.string().hex().length(24).required()
});

module.exports = {
  reportMessageSchema,
  messageIdParamsSchema
};
