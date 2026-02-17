const jwt = require('jsonwebtoken');
const config = require('../config');

exports.signToken = (user) => {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });
};

exports.verifyToken = (token) => jwt.verify(token, config.JWT_SECRET);
