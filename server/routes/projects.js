import express from 'express';
import Project from '../models/Project.js';
import { protect } from '../middleware/auth.js';
import { handleSingleImageUpload, saveUploadedMedia, deleteMediaByUrl } from '../middleware/upload.js';

const router = express.Router();

const parseStringArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // fallback to comma split
      }
    }
    return trimmed.split(',').map((item) => item.trim()).filter(Boolean);
  }
  return [];
};

const parseProjectPayload = (body = {}, uploadedUrl = null, existingProject = null) => {
  const payload = {
    title: body.title,
    slug: body.slug,
    category: body.category,
    shortDescription: body.shortDescription,
    fullDescription: body.fullDescription ?? '',
    liveUrl: body.liveUrl ?? '',
    githubUrl: body.githubUrl ?? '',
    order: body.order !== undefined ? Number(body.order) || 0 : 0
  };

  if (body.technologies !== undefined) {
    payload.technologies = parseStringArray(body.technologies);
  }

  if (body.highlights !== undefined) {
    payload.highlights = parseStringArray(body.highlights);
  }

  if (body.featured !== undefined) {
    payload.featured = body.featured === true || body.featured === 'true';
  }

  if (uploadedUrl) {
    payload.image = uploadedUrl;
  } else if (existingProject) {
    // Preserve existing image untouched when no new file is uploaded
    payload.image = existingProject.image;
  } else if (body.image && body.image !== 'undefined' && body.image !== 'null') {
    payload.image = body.image;
  }

  return payload;
};

// GET all projects (with optional category filter)
router.get('/', async (req, res) => {
  try {
    const { category, featured } = req.query;
    let query = {};
    if (category && category !== 'all') {
      query.category = category;
    }
    if (featured === 'true') {
      query.featured = true;
    }
    const projects = await Project.find(query).sort({ order: 1, createdAt: -1 });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET single project
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST create project (Admin) with permanent MongoDB image upload via Multer
router.post('/', protect, handleSingleImageUpload('image'), async (req, res) => {
  let uploadedUrl = null;
  try {
    if (req.file) {
      const savedMedia = await saveUploadedMedia(req.file);
      uploadedUrl = savedMedia.url;
    }
    const payload = parseProjectPayload(req.body, uploadedUrl);
    const project = new Project(payload);
    const saved = await project.save();
    res.status(201).json(saved);
  } catch (error) {
    if (uploadedUrl) await deleteMediaByUrl(uploadedUrl);
    res.status(400).json({ message: error.message });
  }
});

// PUT update project (Admin) with permanent MongoDB image upload via Multer
router.put('/:id', protect, handleSingleImageUpload('image'), async (req, res) => {
  let uploadedUrl = null;
  try {
    const existingProject = await Project.findById(req.params.id);
    if (!existingProject) return res.status(404).json({ message: 'Project not found' });

    const previousImage = existingProject.image;
    if (req.file) {
      const savedMedia = await saveUploadedMedia(req.file);
      uploadedUrl = savedMedia.url;
    }

    const payload = parseProjectPayload(req.body, uploadedUrl, existingProject);
    const project = await Project.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });

    if (uploadedUrl && previousImage && previousImage !== uploadedUrl) {
      await deleteMediaByUrl(previousImage);
    }

    res.json(project);
  } catch (error) {
    if (uploadedUrl) await deleteMediaByUrl(uploadedUrl);
    res.status(400).json({ message: error.message });
  }
});

// DELETE project (Admin)
router.delete('/:id', protect, async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    await deleteMediaByUrl(project.image);
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
