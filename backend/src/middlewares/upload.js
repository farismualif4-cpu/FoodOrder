const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.memoryStorage();

function imageFileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      new AppError(
        'Only JPEG, PNG, and WebP image files are allowed',
        400,
        'INVALID_FILE_TYPE'
      )
    );
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: imageFileFilter,
});

const uploadSingleImage = upload.single('image');

module.exports = {
  uploadSingleImage,
  MAX_IMAGE_SIZE_BYTES,
};
