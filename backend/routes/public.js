// routes/public.js
// Unauthenticated routes behind a user's private shareId. A user only
// becomes reachable here after opting in via POST /api/auth/share/enable
// (see routes/auth.js), which is what the QR code / share link on the
// Profile page points to.
const express = require('express');
const path = require('path');
const fs = require('fs');
const { getDB } = require('../config/db');
const { UPLOAD_DIR } = require('../middleware/upload');
const { streamFileDownload } = require('../utils/streamUtil');

const router = express.Router();

function findSharedUser(db, shareId) {
  return db.users.find((u) => u.shareId === shareId && u.publicShareEnabled);
}

// GET /api/public/:shareId — public profile summary + milestone list
router.get('/:shareId', (req, res, next) => {
  try {
    const db = getDB();
    const user = findSharedUser(db, req.params.shareId);
    if (!user) {
      const err = new Error('This share link is invalid or is no longer public.');
      err.status = 404;
      err.publicMessage = err.message;
      throw err;
    }

    const milestones = db.milestones
      .filter((m) => m.userId === user.id)
      .sort((a, b) => new Date(b.startDate || b.createdAt) - new Date(a.startDate || a.createdAt))
      .map((m) => ({
        id: m.id,
        title: m.title,
        category: m.category,
        description: m.description,
        organization: m.organization,
        technologies: m.technologies,
        skills: m.skills,
        tags: m.tags,
        startDate: m.startDate,
        endDate: m.endDate,
        status: m.status,
        links: m.links,
        files: (m.files || []).map((f) => ({ filename: f.filename, originalName: f.originalName, mimetype: f.mimetype, size: f.size })),
      }));

    const skills = new Set(milestones.flatMap((m) => m.skills || []));
    const technologies = new Set(milestones.flatMap((m) => m.technologies || []));
    const organizations = new Set(milestones.map((m) => m.organization).filter(Boolean));

    res.json({
      profile: {
        name: user.name,
        bio: user.bio,
        course: user.course || '',
        yearOfStudy: user.yearOfStudy || '',
        semesters: user.semesters || [],
        cgpa: user.cgpa ?? null,
      },
      stats: {
        totalMilestones: milestones.length,
        skills: skills.size,
        technologies: technologies.size,
        organizations: organizations.size,
      },
      milestones,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/:shareId/files/:filename — stream a supporting file from a
// publicly shared profile (no login required; the shareId + filename act as
// the access credential, same trust model as the share link itself).
router.get('/:shareId/files/:filename', (req, res, next) => {
  try {
    const db = getDB();
    const user = findSharedUser(db, req.params.shareId);
    if (!user) {
      const err = new Error('This share link is invalid or is no longer public.');
      err.status = 404;
      throw err;
    }
    const owns = db.milestones.some((m) => m.userId === user.id && (m.files || []).some((f) => f.filename === req.params.filename));
    if (!owns) {
      const err = new Error('File not found.');
      err.status = 404;
      throw err;
    }
    const filePath = path.join(UPLOAD_DIR, req.params.filename);
    if (!fs.existsSync(filePath)) {
      const err = new Error('File not found.');
      err.status = 404;
      throw err;
    }
    streamFileDownload(filePath, res);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
