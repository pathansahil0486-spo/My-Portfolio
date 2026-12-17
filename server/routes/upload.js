import express from 'express';
import { protect } from '../middleware/auth.js';
import { handleSingleImageUpload, saveUploadedMedia } from '../middleware/upload.js';

const router = express.Router();

// POST /api/upload - Upload a single image from device and persist permanently in MongoDB
router.post('/', protect, handleSingleImageUpload('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please choose an image file to upload.' });
    }

    const { media, url } = await saveUploadedMedia(req.file);

    res.status(201).json({
      id: media._id,
      url,
      filename: media.filename,
      originalName: media.originalName,
      mimetype: media.contentType,
      size: media.size
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to store uploaded image.' });
  }
});

export default router;
