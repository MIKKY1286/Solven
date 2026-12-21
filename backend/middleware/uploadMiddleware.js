const multer = require('multer');
const { AppError } = require('../utils/apiResponse');

const ALLOWED_EXTENSIONS = new Set([
  '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.md',
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg',
  '.zip', '.tar', '.gz',
  '.js', '.jsx', '.ts', '.tsx', '.html', '.css', '.json', '.py', '.sql',
  '.mp4', '.webm', '.mov',
]);

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function getExtension(filename = '') {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

function createUploader({ maxSizeMb = 15, imagesOnly = false } = {}) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxSizeMb * 1024 * 1024,
    },
    fileFilter: (req, file, cb) => {
      const ext = getExtension(file.originalname);
      const allowSet = imagesOnly ? IMAGE_EXTENSIONS : ALLOWED_EXTENSIONS;
      if (!allowSet.has(ext)) {
        return cb(
          new AppError(
            imagesOnly
              ? 'Only PNG, JPG, JPEG, and WEBP image files are permitted.'
              : `File type "${ext || 'unknown'}" is not permitted.`,
            400,
            'INVALID_FILE_TYPE'
          )
        );
      }
      return cb(null, true);
    },
  });
}

const uploadMaterialFile = createUploader({ maxSizeMb: 25, imagesOnly: false });
const uploadSubmissionFile = createUploader({ maxSizeMb: 15, imagesOnly: false });
const uploadAvatarFile = createUploader({ maxSizeMb: 5, imagesOnly: true });

module.exports = {
  uploadMaterialFile,
  uploadSubmissionFile,
  uploadAvatarFile,
};
