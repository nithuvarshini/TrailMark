// routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getDB, saveDB } = require('../config/db');
const { createUser, sanitizeUser } = require('../models/User');
const { authRequired } = require('../middleware/auth');
const { validateSemesters, isNonEmptyString } = require('../utils/validate');

const router = express.Router();

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email, name: user.name }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  err.publicMessage = message;
  return err;
}

// POST /api/auth/signup
router.post('/signup', (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!isNonEmptyString(name, 120)) throw badRequest('Name is required.');
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw badRequest('A valid email is required.');
    if (!password || password.length < 6) throw badRequest('Password must be at least 6 characters.');

    const db = getDB();
    const existing = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim());
    if (existing) {
      const err = new Error('An account with this email already exists.');
      err.status = 409;
      err.publicMessage = err.message;
      throw err;
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const user = createUser({ name: name.trim(), email, passwordHash });
    db.users.push(user);
    saveDB();

    const token = signToken(user);
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw badRequest('Email and password are required.');

    const db = getDB();
    const user = db.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase().trim());
    if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
      const err = new Error('Invalid email or password.');
      err.status = 401;
      err.publicMessage = err.message;
      throw err;
    }

    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout — JWTs are stateless; logout is handled client-side
// by discarding the token. Endpoint kept for symmetry / future blacklisting.
router.post('/logout', authRequired, (req, res) => {
  res.json({ message: 'Logged out successfully.' });
});

// GET /api/auth/me
router.get('/me', authRequired, (req, res, next) => {
  try {
    const db = getDB();
    const user = db.users.find((u) => u.id === req.user.id);
    if (!user) {
      const err = new Error('User not found.');
      err.status = 404;
      throw err;
    }
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/me - update profile + academic details
router.put('/me', authRequired, (req, res, next) => {
  try {
    const db = getDB();
    const user = db.users.find((u) => u.id === req.user.id);
    if (!user) {
      const err = new Error('User not found.');
      err.status = 404;
      throw err;
    }

    const { name, bio, avatar, course, yearOfStudy, semesters } = req.body;

    if (name !== undefined) {
      if (!isNonEmptyString(name, 120)) throw badRequest('Name must be a non-empty string.');
      user.name = name.trim();
    }
    if (bio !== undefined) {
      if (typeof bio === 'string' && bio.length > 500) throw badRequest('Bio must be under 500 characters.');
      user.bio = bio;
    }
    if (avatar !== undefined) user.avatar = avatar;
    if (course !== undefined) user.course = course;
    if (yearOfStudy !== undefined) user.yearOfStudy = yearOfStudy;

    if (Array.isArray(semesters)) {
      const semesterErrors = validateSemesters(semesters);
      if (semesterErrors.length) throw badRequest(semesterErrors.join(' '));
      user.semesters = semesters
        .filter((s) => s && s.semester && s.gpa !== '' && s.gpa !== null && s.gpa !== undefined)
        .map((s) => ({ semester: String(s.semester).trim(), gpa: Number(s.gpa) }));
      user.cgpa = user.semesters.length
        ? Number((user.semesters.reduce((sum, s) => sum + s.gpa, 0) / user.semesters.length).toFixed(2))
        : null;
    }

    saveDB();
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/share/enable
router.post('/share/enable', authRequired, (req, res, next) => {
  try {
    const db = getDB();
    const user = db.users.find((u) => u.id === req.user.id);
    if (!user) {
      const err = new Error('User not found.');
      err.status = 404;
      throw err;
    }
    if (!user.shareId) user.shareId = uuidv4();
    user.publicShareEnabled = true;
    saveDB();
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/share/disable
router.post('/share/disable', authRequired, (req, res, next) => {
  try {
    const db = getDB();
    const user = db.users.find((u) => u.id === req.user.id);
    if (!user) {
      const err = new Error('User not found.');
      err.status = 404;
      throw err;
    }
    user.publicShareEnabled = false;
    saveDB();
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
