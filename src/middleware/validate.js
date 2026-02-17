const Joi = require('joi');

// schemas: { body?: Joi.Schema, params?: Joi.Schema, query?: Joi.Schema }
module.exports = (schemas) => (req, res, next) => {
  const validationOptions = { abortEarly: false, allowUnknown: false, stripUnknown: true };

  try {
    if (schemas.body) {
      const { error, value } = schemas.body.validate(req.body, validationOptions);
      if (error) return res.status(400).json({ success: false, error: error.details.map(d => d.message).join(', ') });
      req.body = value;
    }

    if (schemas.params) {
      const { error, value } = schemas.params.validate(req.params, validationOptions);
      if (error) return res.status(400).json({ success: false, error: error.details.map(d => d.message).join(', ') });
      req.params = value;
    }

    if (schemas.query) {
      const { error, value } = schemas.query.validate(req.query, validationOptions);
      if (error) return res.status(400).json({ success: false, error: error.details.map(d => d.message).join(', ') });
      req.query = value;
    }

    return next();
  } catch (err) {
    return res.status(400).json({ success: false, error: 'Invalid request' });
  }
};
