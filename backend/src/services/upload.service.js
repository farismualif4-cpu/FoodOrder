const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const AppError = require('../utils/AppError');

function uploadImageBuffer(buffer, { folder = 'foodorder/menus' } = {}) {
  if (!buffer || !Buffer.isBuffer(buffer)) {
    throw new AppError('Image file is required', 400, 'FILE_REQUIRED');
  }

  if (!isCloudinaryConfigured()) {
    throw new AppError(
      'Cloudinary image upload is not configured on the server',
      503,
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 1200, height: 900, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error || !result) {
          return reject(
            new AppError(
              error?.message || 'Failed to upload image to Cloudinary',
              502,
              'CLOUDINARY_UPLOAD_FAILED'
            )
          );
        }
        return resolve({
          imageUrl: result.secure_url,
          imagePublicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

async function deleteCloudinaryImage(publicId) {
  if (!publicId || !isCloudinaryConfigured()) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId);
  } catch {
    // Non-fatal cleanup failure should not block primary operation
  }
}

module.exports = {
  uploadImageBuffer,
  deleteCloudinaryImage,
};
