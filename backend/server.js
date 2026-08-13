// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const { connectDB } = require('./config/db');

const authRoutes = require('./routes/auth');
const milestoneRoutes = require('./routes/milestones');
const uploadRoutes = require('./routes/upload');
const analyticsRoutes = require('./routes/analytics');
const publicRoutes = require('./routes/public');
const documentsRoutes = require('./routes/documents');
const nextActionsRoutes = require('./routes/nextActions');
const upcomingRoutes = require('./routes/upcoming');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// ----- Database connection (must happen before requests are served) -----
connectDB();

// ----- Core middleware -----
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// simple request logger middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

// serve uploaded files statically (previews) - downloads go through the streaming route
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ----- API routes -----
app.get('/api', (req, res) => {
  res.json({ name: 'TrailMark API', status: 'ok', version: '2.0.0' });
});

app.use('/api/auth', authRoutes);
app.use('/api/milestones', milestoneRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/next-actions', nextActionsRoutes);
app.use('/api/upcoming', upcomingRoutes);

// ----- 404 + error handling -----
app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`TrailMark API running on http://localhost:${PORT}`);
});

module.exports = app;
