const path = require('path');
const fs = require('fs');

/**
 * Validate file upload
 */
const validateFileUpload = (file, maxSize = 5 * 1024 * 1024) => {
  if (!file) {
    return { valid: false, error: 'Aucun fichier sélectionné' };
  }

  const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
  const fileExtension = path.extname(file.originalname).toLowerCase().substr(1);

  if (!allowedExtensions.includes(fileExtension)) {
    return {
      valid: false,
      error: 'Format de fichier non autorisé. Utilisez: jpg, png, gif, webp',
    };
  }

  if (file.size > maxSize) {
    return {
      valid: false,
      error: `La taille du fichier dépasse ${Math.round(maxSize / 1024 / 1024)}MB`,
    };
  }

  return { valid: true };
};

/**
 * Save uploaded file
 */
const saveUploadedFile = (file, uploadDir) => {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filename = `${Date.now()}-${Math.random()
    .toString(36)
    .substr(2, 9)}${path.extname(file.originalname)}`;
  const filepath = path.join(uploadDir, filename);

  fs.writeFileSync(filepath, file.buffer);
  return filename;
};

/**
 * Delete uploaded file
 */
const deleteUploadedFile = (filename, uploadDir) => {
  const filepath = path.join(uploadDir, filename);

  if (fs.existsSync(filepath)) {
    fs.unlinkSync(filepath);
  }
};

module.exports = {
  validateFileUpload,
  saveUploadedFile,
  deleteUploadedFile,
};
