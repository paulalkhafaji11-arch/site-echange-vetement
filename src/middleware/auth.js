const jwtUtil = require('../utils/jwt');
const User = require('../models/User');

module.exports = async function (req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ success: false, error: 'No token provided' });

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwtUtil.verifyToken(token);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ success: false, error: 'Invalid token (user not found)' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }
};
