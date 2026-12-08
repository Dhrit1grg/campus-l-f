import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_UPLOAD_BYTES } from '../config/constants.js';

export const uploadDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../uploads');
mkdirSync(uploadDir, { recursive: true });

const extensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

export const uploadPhoto = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDir),
    filename: (_req, file, callback) =>
      callback(null, randomUUID() + (extensions[file.mimetype] || extname(file.originalname).toLowerCase()))
  }),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 12 },
  fileFilter: (_req, file, callback) =>
    extensions[file.mimetype]
      ? callback(null, true)
      : callback(new Error('Photo must be JPG, PNG, or WebP.'))
});
