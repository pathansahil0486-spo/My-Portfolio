import express from 'express';
import Profile from '../models/Profile.js';
import { protect } from '../middleware/auth.js';
import { handleSingleImageUpload, saveUploadedMedia, deleteMediaByUrl } from '../middleware/upload.js';

const router = express.Router();

const parseJsonOrValue = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'object') return value;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return fallback;
};

const parseRoles = (value) => {
  if (Array.isArray(value)) {
    return value.map((r) => String(r).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((r) => String(r).trim()).filter(Boolean);
        }
      } catch {
        // fallback to comma split
      }
    }
    return trimmed.split(',').map((r) => r.trim()).filter(Boolean);
  }
  return undefined;
};

// GET profile
router.get('/', async (req, res) => {
  try {
    const profile = await Profile.findOne();
    res.json(profile || {});
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT update profile (Admin only) with permanent MongoDB avatar upload via Multer
router.put('/', protect, handleSingleImageUpload('avatar'), async (req, res) => {
  let uploadedUrl = null;
  try {
    let profile = await Profile.findOne();
    const existingAvatar = profile?.avatarUrl;

    const updateData = {};
    const scalarFields = ['name', 'title', 'bio', 'about', 'email', 'phone', 'location', 'resumeUrl'];
    scalarFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    const parsedRoles = parseRoles(req.body.roles);
    if (parsedRoles !== undefined) {
      updateData.roles = parsedRoles;
    }

    if (req.body.socialLinks !== undefined) {
      updateData.socialLinks = parseJsonOrValue(req.body.socialLinks, profile?.socialLinks || {});
    }
    if (req.body.stats !== undefined) {
      updateData.stats = parseJsonOrValue(req.body.stats, profile?.stats || {});
    }
    if (req.body.status !== undefined) {
      updateData.status = parseJsonOrValue(req.body.status, profile?.status || {});
    }

    if (req.file) {
      const savedMedia = await saveUploadedMedia(req.file);
      uploadedUrl = savedMedia.url;
      updateData.avatarUrl = uploadedUrl;
    } else if (existingAvatar) {
      // Preserve existing avatar when no new device image is uploaded
      updateData.avatarUrl = existingAvatar;
    } else if (req.body.avatarUrl) {
      updateData.avatarUrl = req.body.avatarUrl;
    }

    if (!profile) {
      profile = new Profile(updateData);
    } else {
      Object.assign(profile, updateData);
    }

    const updated = await profile.save();

    if (uploadedUrl && existingAvatar && existingAvatar !== uploadedUrl) {
      await deleteMediaByUrl(existingAvatar);
    }

    res.json(updated);
  } catch (error) {
    if (uploadedUrl) await deleteMediaByUrl(uploadedUrl);
    res.status(400).json({ message: error.message });
  }
});

export default router;
