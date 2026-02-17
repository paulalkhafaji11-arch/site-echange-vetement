const Joi = require('joi');

const createExchangeSchema = Joi.object({
  owner: Joi.string().hex().length(24).required(),
  itemsRequested: Joi.array().items(Joi.string().hex().length(24)).min(1).required(),
  itemsOffered: Joi.array().items(Joi.string().hex().length(24)).min(0).optional(),
  metadata: Joi.object().optional(),
  payment: Joi.object({
    amount: Joi.number().integer().min(1).required(),
    currency: Joi.string().max(10).default('EUR'),
    status: Joi.string().valid('pending', 'blocked', 'released', 'refunded').default('pending')
  }).optional()
});

module.exports = { createExchangeSchema };
