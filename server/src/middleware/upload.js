import multer from 'multer';
import { MAX_ITEM_PHOTOS, MAX_UPLOAD_BYTES } from '../config/constants.js';

const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadPhotos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: MAX_ITEM_PHOTOS, fields: 20 },
  fileFilter: (_req, file, callback) =>
    allowedMimes.has(file.mimetype)
      ? callback(null, true)
      : callback(new Error('Photo must be JPG, PNG, or WebP.'))
});
