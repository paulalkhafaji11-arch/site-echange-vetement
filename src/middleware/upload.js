const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const isAllowedImage = (file) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/jpg'];
  const allowedExts = ['.jpg', '.jpeg', '.png'];
  const ext = path.extname(file.originalname || '').toLowerCase();
  return allowedMimes.includes(file.mimetype) && allowedExts.includes(ext);
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const userId = req.user && req.user._id ? req.user._id.toString() : 'anonymous';
    const now = new Date();
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const dest = path.join(UPLOAD_ROOT, 'items', userId, year, month);
    ensureDir(dest);
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const random = crypto.randomBytes(8).toString('hex');
    cb(null, `${Date.now()}-${random}${ext}`);
  }
});

const uploadItemImages = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    if (!isAllowedImage(file)) return cb(new Error('INVALID_FILE_TYPE'));
    return cb(null, true);
  }
}).array('images', 5);

const handleMulterError = (err, req, res, next) => {
  if (!err) return next();

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, error: 'Each image must be 5MB or less' });
  }

  if (err.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({ success: false, error: 'Maximum 5 images allowed' });
  }

  if (err.message === 'INVALID_FILE_TYPE') {
    return res.status(400).json({ success: false, error: 'Only jpg, jpeg, png images are allowed' });
  }

  return res.status(400).json({ success: false, error: 'Upload failed' });
};

module.exports = {
  uploadItemImages,
  handleMulterError,
  UPLOAD_ROOT
};
