// routes/milestones.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const { getDB, saveDB } = require('../config/db');
const { createMilestone } = require('../models/Milestone');
const { authRequired } = require('../middleware/auth');
const { upload, UPLOAD_DIR } = require('../middleware/upload');
const { hashFileContent } = require('../utils/bufferUtil');
const { streamCopyFile } = require('../utils/streamUtil');
const { findDuplicateFile } = require('../utils/dedupUtil');
const { isValidId, validateMilestonePayload } = require('../utils/validate');

const router = express.Router();

const BACKUP_DIR = path.join(__dirname, '..', 'uploads', '_backup');
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });

function toArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  err.publicMessage = message;
  return err;
}
function notFound(message = 'Milestone not found.') {
  const err = new Error(message);
  err.status = 404;
  err.publicMessage = message;
  return err;
}

function buildFileRecord(f, contentHash) {
  return {
    filename: f.filename,
    originalName: f.originalname,
    mimetype: f.mimetype,
    size: f.size,
    contentHash,
    uploadedAt: new Date().toISOString(),
  };
}

// GET /api/milestones  (search + filter, including evidence=missing|present)
router.get('/', authRequired, (req, res, next) => {
  try {
    const db = getDB();
    let items = db.milestones.filter((m) => m.userId === req.user.id);

    const { q, category, skill, organization, technology, year, tag, status, sort, evidence } = req.query;

    if (q) {
      const query = q.toLowerCase();
      items = items.filter(
        (m) =>
          m.title.toLowerCase().includes(query) ||
          (m.description || '').toLowerCase().includes(query) ||
          (m.organization || '').toLowerCase().includes(query) ||
          (m.technologies || []).some((t) => t.toLowerCase().includes(query)) ||
          (m.skills || []).some((s) => s.toLowerCase().includes(query)) ||
          (m.tags || []).some((t) => t.toLowerCase().includes(query))
      );
    }
    if (category) items = items.filter((m) => m.category === category);
    if (status) items = items.filter((m) => m.status === status);
    if (skill) items = items.filter((m) => (m.skills || []).includes(skill));
    if (organization) items = items.filter((m) => (m.organization || '').trim().toLowerCase() === organization.trim().toLowerCase());
    if (technology) items = items.filter((m) => (m.technologies || []).includes(technology));
    if (tag) items = items.filter((m) => (m.tags || []).includes(tag));
    if (year) items = items.filter((m) => (m.startDate || '').startsWith(String(year)));
    if (evidence === 'missing') items = items.filter((m) => (m.files || []).length === 0);
    if (evidence === 'present') items = items.filter((m) => (m.files || []).length > 0);

    function sortValue(m) {
      const t = m.startDate ? new Date(m.startDate).getTime() : NaN;
      return Number.isNaN(t) ? null : t;
    }
    const oldestFirst = sort === 'oldest';
    items = [...items].sort((a, b) => {
      const av = sortValue(a);
      const bv = sortValue(b);
      if (av === null && bv === null) return new Date(b.createdAt) - new Date(a.createdAt);
      if (av === null) return 1;
      if (bv === null) return -1;
      if (av !== bv) return oldestFirst ? av - bv : bv - av;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    res.json({ milestones: items, count: items.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/milestones/:id
router.get('/:id', authRequired, (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) throw badRequest('Invalid milestone id.');
    const db = getDB();
    const milestone = db.milestones.find((m) => m.id === req.params.id && m.userId === req.user.id);
    if (!milestone) throw notFound();
    res.json({ milestone });
  } catch (err) {
    next(err);
  }
});

// POST /api/milestones  (create, with optional file attachments)
router.post('/', authRequired, upload.array('files', 10), (req, res, next) => {
  try {
    const errors = validateMilestonePayload(req.body, { requireTitleCategory: true });
    if (errors.length) throw badRequest(errors.join(' '));

    const db = getDB();
    const duplicateWarnings = [];
    const files = (req.files || []).map((f) => {
      const contentHash = hashFileContent(path.join(UPLOAD_DIR, f.filename));
      const dup = findDuplicateFile(db, req.user.id, contentHash);
      if (dup) duplicateWarnings.push({ filename: f.originalname, matchedMilestoneTitle: dup.milestoneTitle, matchedMilestoneId: dup.milestoneId });
      const backupPath = path.join(BACKUP_DIR, f.filename);
      streamCopyFile(path.join(UPLOAD_DIR, f.filename), backupPath).catch((e) => console.error('[backup] failed:', e.message));
      return buildFileRecord(f, contentHash);
    });

    const milestone = createMilestone({
      userId: req.user.id,
      title: req.body.title,
      category: req.body.category,
      description: req.body.description,
      organization: req.body.organization,
      technologies: toArray(req.body.technologies),
      skills: toArray(req.body.skills),
      tags: toArray(req.body.tags),
      startDate: req.body.startDate,
      endDate: req.body.endDate,
      status: req.body.status,
      links: { github: req.body.githubLink, demo: req.body.demoLink, verification: req.body.verificationLink },
      files,
    });

    db.milestones.push(milestone);
    saveDB();

    res.status(201).json({ milestone, duplicateWarnings });
  } catch (err) {
    next(err);
  }
});

// PUT /api/milestones/:id
router.put('/:id', authRequired, upload.array('files', 10), (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) throw badRequest('Invalid milestone id.');
    const errors = validateMilestonePayload(req.body, { requireTitleCategory: false });
    if (errors.length) throw badRequest(errors.join(' '));

    const db = getDB();
    const milestone = db.milestones.find((m) => m.id === req.params.id && m.userId === req.user.id);
    if (!milestone) throw notFound();

    const fields = ['title', 'category', 'description', 'organization', 'startDate', 'endDate', 'status'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) milestone[f] = req.body[f];
    });
    if (req.body.technologies !== undefined) milestone.technologies = toArray(req.body.technologies);
    if (req.body.skills !== undefined) milestone.skills = toArray(req.body.skills);
    if (req.body.tags !== undefined) milestone.tags = toArray(req.body.tags);

    milestone.links = milestone.links || {};
    if (req.body.githubLink !== undefined) milestone.links.github = req.body.githubLink;
    if (req.body.demoLink !== undefined) milestone.links.demo = req.body.demoLink;
    if (req.body.verificationLink !== undefined) milestone.links.verification = req.body.verificationLink;

    const duplicateWarnings = [];
    (req.files || []).forEach((f) => {
      const contentHash = hashFileContent(path.join(UPLOAD_DIR, f.filename));
      const dup = findDuplicateFile(db, req.user.id, contentHash, milestone.id);
      if (dup) duplicateWarnings.push({ filename: f.originalname, matchedMilestoneTitle: dup.milestoneTitle, matchedMilestoneId: dup.milestoneId });
      const backupPath = path.join(BACKUP_DIR, f.filename);
      streamCopyFile(path.join(UPLOAD_DIR, f.filename), backupPath).catch((e) => console.error('[backup] failed:', e.message));
      milestone.files.push(buildFileRecord(f, contentHash));
    });

    milestone.updatedAt = new Date().toISOString();
    saveDB();

    res.json({ milestone, duplicateWarnings });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/milestones/:id/files/:filename  (remove a single attached file)
router.delete('/:id/files/:filename', authRequired, (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) throw badRequest('Invalid milestone id.');
    const db = getDB();
    const milestone = db.milestones.find((m) => m.id === req.params.id && m.userId === req.user.id);
    if (!milestone) throw notFound();

    const fileIdx = (milestone.files || []).findIndex((f) => f.filename === req.params.filename);
    if (fileIdx === -1) throw notFound('File not found on this milestone.');

    const [removedFile] = milestone.files.splice(fileIdx, 1);
    milestone.updatedAt = new Date().toISOString();
    saveDB();

    const diskPath = path.join(UPLOAD_DIR, removedFile.filename);
    fs.existsSync(diskPath) && fs.unlinkSync(diskPath);

    res.json({ milestone });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/milestones/:id
router.delete('/:id', authRequired, (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) throw badRequest('Invalid milestone id.');
    const db = getDB();
    const idx = db.milestones.findIndex((m) => m.id === req.params.id && m.userId === req.user.id);
    if (idx === -1) throw notFound();

    const [removed] = db.milestones.splice(idx, 1);
    saveDB();

    (removed.files || []).forEach((f) => {
      const p = path.join(UPLOAD_DIR, f.filename);
      fs.existsSync(p) && fs.unlinkSync(p);
    });

    // Clean up any Next Actions linked to the deleted milestone so they
    // don't point at a dangling id.
    const db2 = getDB();
    let touched = false;
    db2.nextActions.forEach((a) => {
      if (a.linkedMilestone === removed.id) {
        a.linkedMilestone = null;
        touched = true;
      }
    });
    if (touched) saveDB();

    res.json({ message: 'Milestone deleted.', id: removed.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
