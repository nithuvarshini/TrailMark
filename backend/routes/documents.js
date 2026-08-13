// routes/documents.js
// Aggregates every file across all of a user's milestones into one flat,
// searchable list — the "Documents / Files" section. Files live embedded
// inside milestone records; this route just flattens and filters them.
const express = require('express');
const { getDB } = require('../config/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

function typeOf(mimetype) {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype === 'application/pdf') return 'pdf';
  if (mimetype.includes('word')) return 'doc';
  if (mimetype.includes('presentation') || mimetype.includes('powerpoint')) return 'ppt';
  if (mimetype.includes('zip')) return 'zip';
  if (mimetype.startsWith('video/')) return 'video';
  return 'other';
}

// GET /api/documents — flat list of every file, newest first
router.get('/', authRequired, (req, res, next) => {
  try {
    const db = getDB();
    const { q, type } = req.query;
    const milestones = db.milestones.filter((m) => m.userId === req.user.id);

    let documents = [];
    milestones.forEach((m) => {
      (m.files || []).forEach((f) => {
        documents.push({
          filename: f.filename,
          originalName: f.originalName,
          mimetype: f.mimetype,
          size: f.size,
          uploadedAt: f.uploadedAt,
          type: typeOf(f.mimetype),
          milestoneId: m.id,
          milestoneTitle: m.title,
          milestoneCategory: m.category,
        });
      });
    });

    if (type) documents = documents.filter((d) => d.type === type);
    if (q) {
      const query = q.trim().toLowerCase();
      documents = documents.filter(
        (d) => d.originalName.toLowerCase().includes(query) || d.milestoneTitle.toLowerCase().includes(query)
      );
    }

    documents.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

    res.json({ documents, count: documents.length });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
