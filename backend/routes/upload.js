// routes/upload.js
// Standalone "quick upload" was removed in favor of always attaching files
// directly to a milestone (see routes/milestones.js PUT), so a file's
// destination is never ambiguous. This route only streams downloads.
const express = require('express');
const path = require('path');
const fs = require('fs');
const { UPLOAD_DIR } = require('../middleware/upload');
const { authRequired } = require('../middleware/auth');
const { streamFileDownload } = require('../utils/streamUtil');
const { getDB } = require('../config/db');

const router = express.Router();

// GET /api/upload/files/:filename - stream a file back to the client.
// Ownership is verified first: a file is only downloadable by the user who
// owns the milestone it's attached to.
router.get('/files/:filename', authRequired, (req, res, next) => {
  try {
    const db = getDB();
    const owns = db.milestones.some(
      (m) => m.userId === req.user.id && (m.files || []).some((f) => f.filename === req.params.filename)
    );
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
