import multer from 'multer';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import Media from '../models/Media.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const uploadsDir = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const allowedMimeTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'image/avif',
  'image/jfif'
]);

const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.avif', '.jfif']);

const extensionToMime = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.jfif': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif'
};

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (
    allowedMimeTypes.has(file.mimetype) ||
    ((!file.mimetype || file.mimetype === 'application/octet-stream') && allowedExtensions.has(ext))
  ) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (JPG, PNG, WEBP, GIF, SVG, AVIF) are allowed.'), false);
  }
};

// Memory storage keeps uploaded bytes in req.file.buffer so we persist permanently in MongoDB Atlas
export const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max (safely within MongoDB 16MB BSON limit)
  }
});

export const handleSingleImageUpload = (fieldName = 'image') => (req, res, next) => {
  upload.single(fieldName)(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Image size must be 10MB or less.' });
      }
      return res.status(400).json({ message: err.message });
    }
    if (err) {
      return res.status(400).json({ message: err.message || 'Invalid image upload.' });
    }
    next();
  });
};

export const saveUploadedMedia = async (file) => {
  if (!file || !file.buffer) {
    throw new Error('No image buffer received for upload.');
  }

  const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
  const rawBase = path.basename(file.originalname || 'image', ext);
  const safeBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'image';
  const uniqueFilename = `${safeBase}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;

  const contentType =
    file.mimetype && file.mimetype !== 'application/octet-stream'
      ? file.mimetype
      : extensionToMime[ext] || 'image/png';

  const media = await Media.create({
    filename: uniqueFilename,
    originalName: file.originalname || uniqueFilename,
    contentType,
    size: file.size || file.buffer.length,
    data: file.buffer
  });

  return {
    media,
    url: `/api/media/${media._id}`
  };
};

export const deleteMediaByUrl = async (url) => {
  if (!url || typeof url !== 'string') return;
  if (!url.startsWith('/api/media/')) return;

  const id = url.replace('/api/media/', '').split('?')[0].trim();
  if (!mongoose.Types.ObjectId.isValid(id)) return;

  try {
    await Media.findByIdAndDelete(id);
  } catch (err) {
    console.warn('Could not clean up previous media document:', err.message);
  }
};
