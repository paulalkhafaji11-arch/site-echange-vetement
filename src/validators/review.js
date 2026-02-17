const Joi = require('joi');

const createReviewSchema = Joi.object({
  exchange: Joi.string().hex().length(24).required(),
  to: Joi.string().hex().length(24).required(),
  rating: Joi.number().integer().min(1).max(5).required(),
  comment: Joi.string().max(1000).optional()
});

module.exports = { createReviewSchema };
