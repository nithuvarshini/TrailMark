// utils/bufferUtil.js
// Node.js Buffers, used for real work rather than a standalone demo: every
// uploaded file's actual bytes are read into a Buffer and hashed, which is
// what powers duplicate-file detection across a user's milestones.
const fs = require('fs');
const crypto = require('crypto');

function hashFileContent(filePath) {
  const contentBuffer = fs.readFileSync(filePath); // Buffer of the file's raw bytes
  return crypto.createHash('sha256').update(contentBuffer).digest('hex');
}

module.exports = { hashFileContent };
