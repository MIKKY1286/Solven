const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { AppError } = require('../utils/apiResponse');

async function uploadBufferToCloudinary(buffer, { folder = 'solven/uploads', originalName = 'file', resourceType = 'auto' } = {}) {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend .env.',
      503,
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  return new Promise((resolve, reject) => {
    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        public_id: `${Date.now()}_${safeName.replace(/\.[^/.]+$/, '')}`,
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) return reject(new AppError(`File upload failed: ${error.message}`, 502));
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          bytes: result.bytes,
          format: result.format,
          resourceType: result.resource_type,
        });
      }
    );
    uploadStream.end(buffer);
  });
}

async function deleteFromCloudinary(publicId, resourceType = 'auto') {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType === 'auto' ? 'raw' : resourceType });
  } catch (err) {
    console.warn('[SOLVENN][Cloudinary] Cleanup warning:', err.message);
  }
}

module.exports = {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  isCloudinaryConfigured,
};
