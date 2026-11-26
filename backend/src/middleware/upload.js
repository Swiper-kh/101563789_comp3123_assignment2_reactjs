const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const { UPLOAD_DIR, MAX_UPLOAD_MB } = require('../config/env');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// The extension comes from this map, never from the uploaded file name
const ALLOWED = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  // Random, unguessable name: no path traversal, no overwriting, no user-controlled name
  filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${ALLOWED[file.mimetype]}`),
});

const multerUpload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 20, fieldSize: 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED[file.mimetype]) {
      return cb(ApiError.badRequest('Invalid file type. Only JPEG, PNG and WebP images are allowed'));
    }
    return cb(null, true);
  },
}).single('profile_picture');

// Checks the first bytes of the saved file so a renamed non-image
// (for example a script sent as image/png) is rejected.
function hasImageSignature(filePath, mimetype) {
  const buf = Buffer.alloc(12);
  const fd = fs.openSync(filePath, 'r');
  try {
    fs.readSync(fd, buf, 0, 12, 0);
  } finally {
    fs.closeSync(fd);
  }
  if (mimetype === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mimetype === 'image/png') return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mimetype === 'image/webp') return buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

const removeFile = (filePath) => {
  if (filePath) fs.unlink(filePath, () => {});
};

// Parses multipart/form-data for employee create/update. JSON bodies pass straight through.
module.exports = function uploadProfilePicture(req, res, next) {
  if (!req.is('multipart/form-data')) return next();

  return multerUpload(req, res, (err) => {
    if (err) {
      let error = err;
      if (err instanceof multer.MulterError) {
        error = err.code === 'LIMIT_FILE_SIZE'
          ? new ApiError(413, `File too large. Maximum size is ${MAX_UPLOAD_MB} MB`)
          : ApiError.badRequest(
            err.code === 'LIMIT_UNEXPECTED_FILE'
              ? 'Only one image may be uploaded, in the field "profile_picture"'
              : `Upload error: ${err.message}`
          );
      }
      logger.warn('Profile picture rejected', { user_id: req.user && req.user.id, reason: error.message });
      return next(error);
    }

    if (req.file && !hasImageSignature(req.file.path, req.file.mimetype)) {
      removeFile(req.file.path);
      req.file = undefined;
      logger.warn('Profile picture rejected', { user_id: req.user && req.user.id, reason: 'content does not match image type' });
      return next(ApiError.badRequest('Invalid file. The file content is not a valid JPEG, PNG or WebP image'));
    }
    return next();
  });
};

module.exports.removeFile = removeFile;
