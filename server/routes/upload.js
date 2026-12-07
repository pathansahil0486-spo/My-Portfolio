import express from 'express';
import { protect } from '../middleware/auth.js';
import { handleSingleImageUpload } from '../middleware/upload.js';

const router = express.Router();

// POST /api/upload - Upload a single image from device
router.post('/', protect, handleSingleImageUpload('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please choose an image file to upload.' });
  }

  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    filename: req.file.filename,
    originalName: req.file.originalname,
    mimetype: req.file.mimetype,
    size: req.file.size
  });
});

export default router;
