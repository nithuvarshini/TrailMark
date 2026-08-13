// utils/streamUtil.js
// Real (non-decorative) uses of Node.js Streams:
//  1. streamCopyFile     - used to back up an uploaded file right after
//                          it lands in /uploads (createReadStream -> createWriteStream)
//  2. streamFileDownload - used by the file-download routes to stream a
//                          file back to the client instead of loading it
//                          fully into memory

const fs = require('fs');
const path = require('path');

function streamCopyFile(sourcePath, destPath) {
  return new Promise((resolve, reject) => {
    let bytesTransferred = 0;
    const events = [];

    const readStream = fs.createReadStream(sourcePath);
    const writeStream = fs.createWriteStream(destPath);

    readStream.on('open', () => events.push('open'));
    readStream.on('data', (chunk) => {
      bytesTransferred += chunk.length;
      events.push('data');
    });
    readStream.on('end', () => events.push('end'));
    readStream.on('error', (err) => {
      events.push('error');
      reject(err);
    });

    writeStream.on('close', () => {
      events.push('close');
      resolve({ bytesTransferred, events });
    });
    writeStream.on('error', (err) => {
      events.push('error');
      reject(err);
    });

    readStream.pipe(writeStream);
  });
}

function streamFileDownload(filePath, res) {
  const stat = fs.statSync(filePath);
  res.setHeader('Content-Length', stat.size);
  res.setHeader('Content-Disposition', `attachment; filename="${path.basename(filePath)}"`);

  const readStream = fs.createReadStream(filePath);
  readStream.on('error', (err) => {
    if (!res.headersSent) {
      res.status(500).json({ error: 'Stream error while downloading file', details: err.message });
    }
  });
  readStream.pipe(res);
}

module.exports = { streamCopyFile, streamFileDownload };
