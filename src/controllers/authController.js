const User = require('../models/User');
const jwtUtil = require('../utils/jwt');

exports.register = async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, error: 'Email and password required' });

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ success: false, error: 'Email already in use' });

    const user = new User({ email, password, name });
    await user.save();
    const token = jwtUtil.signToken(user);
    res.status(201).json({ success: true, data: { user: { id: user._id, email: user.email, name: user.name, role: user.role }, token } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Registration failed' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, error: 'Email and password required' });

    const user = await User.findOne({ email }).select('+password');
    if (!user) return res.status(401).json({ success: false, error: 'Invalid credentials' });

    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ success: false, error: 'Invalid credentials' });

    const token = jwtUtil.signToken(user);
    res.json({ success: true, data: { user: { id: user._id, email: user.email, name: user.name, role: user.role }, token } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Login failed' });
  }
};

exports.me = async (req, res) => {
  const user = req.user;
  res.json({ success: true, data: { id: user._id, email: user.email, name: user.name, role: user.role } });
};
