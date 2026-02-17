module.exports = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, error: 'Not authenticated' });
  if (!allowedRoles.length) return next();
  if (!allowedRoles.includes(req.user.role)) return res.status(403).json({ success: false, error: 'Forbidden' });
  next();
};
