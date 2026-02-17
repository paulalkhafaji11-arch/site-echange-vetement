const path = require('path');
const { UPLOAD_ROOT } = require('../middleware/upload');

exports.uploadItemImages = async (req, res) => {
  const files = req.files || [];

  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const data = files.map((file) => {
    const relativePath = path.relative(UPLOAD_ROOT, file.path).split(path.sep).join('/');
    return {
      filename: file.filename,
      url: `${baseUrl}/uploads/${relativePath}`,
      path: `/uploads/${relativePath}`,
      size: file.size,
      mimetype: file.mimetype
    };
  });

  res.status(201).json({ success: true, data });
};
