import express from 'express';
import mongoose from 'mongoose';
import Media from '../models/Media.js';

const router = express.Router();

// GET /api/media/:id - Serve permanently stored image bytes from MongoDB Atlas
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'Image not found' });
    }

    const media = await Media.findById(id);
    if (!media || !media.data) {
      return res.status(404).json({ message: 'Image not found' });
    }

    res.set({
      'Content-Type': media.contentType || 'image/png',
      'Content-Length': media.size || media.data.length,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Cross-Origin-Resource-Policy': 'cross-origin'
    });

    res.send(media.data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
