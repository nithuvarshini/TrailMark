// routes/nextActions.js
// CRUD for simple student to-do items ("Upload certificate", "Update
// resume", etc.), optionally linked to a milestone and/or a due date.
const express = require('express');
const { getDB, saveDB } = require('../config/db');
const { createNextAction } = require('../models/NextAction');
const { authRequired } = require('../middleware/auth');
const { isValidId, validateNextActionPayload } = require('../utils/validate');

const router = express.Router();

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  err.publicMessage = message;
  return err;
}
function notFound(message = 'Next action not found.') {
  const err = new Error(message);
  err.status = 404;
  err.publicMessage = message;
  return err;
}

// GET /api/next-actions
router.get('/', authRequired, (req, res, next) => {
  try {
    const db = getDB();
    let items = db.nextActions.filter((a) => a.userId === req.user.id);
    if (req.query.status) items = items.filter((a) => a.status === req.query.status);
    items = [...items].sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return new Date(b.createdAt) - new Date(a.createdAt);
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
    res.json({ nextActions: items });
  } catch (err) {
    next(err);
  }
});

// POST /api/next-actions
router.post('/', authRequired, (req, res, next) => {
  try {
    const errors = validateNextActionPayload(req.body, { requireTitle: true });
    if (errors.length) throw badRequest(errors.join(' '));

    const db = getDB();
    if (req.body.linkedMilestone) {
      const owns = db.milestones.some((m) => m.id === req.body.linkedMilestone && m.userId === req.user.id);
      if (!owns) throw badRequest('linkedMilestone must refer to one of your own milestones.');
    }

    const action = createNextAction({
      userId: req.user.id,
      title: req.body.title,
      dueDate: req.body.dueDate,
      status: req.body.status,
      linkedMilestone: req.body.linkedMilestone,
    });
    db.nextActions.push(action);
    saveDB();

    res.status(201).json({ nextAction: action });
  } catch (err) {
    next(err);
  }
});

// PUT /api/next-actions/:id
router.put('/:id', authRequired, (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) throw badRequest('Invalid id.');
    const errors = validateNextActionPayload(req.body, { requireTitle: false });
    if (errors.length) throw badRequest(errors.join(' '));

    const db = getDB();
    const action = db.nextActions.find((a) => a.id === req.params.id && a.userId === req.user.id);
    if (!action) throw notFound();

    if (req.body.linkedMilestone) {
      const owns = db.milestones.some((m) => m.id === req.body.linkedMilestone && m.userId === req.user.id);
      if (!owns) throw badRequest('linkedMilestone must refer to one of your own milestones.');
    }

    ['title', 'dueDate', 'status'].forEach((f) => {
      if (req.body[f] !== undefined) action[f] = req.body[f];
    });
    if (req.body.linkedMilestone !== undefined) action.linkedMilestone = req.body.linkedMilestone || null;
    action.updatedAt = new Date().toISOString();

    saveDB();
    res.json({ nextAction: action });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/next-actions/:id
router.delete('/:id', authRequired, (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) throw badRequest('Invalid id.');
    const db = getDB();
    const idx = db.nextActions.findIndex((a) => a.id === req.params.id && a.userId === req.user.id);
    if (idx === -1) throw notFound();
    const [removed] = db.nextActions.splice(idx, 1);
    saveDB();
    res.json({ message: 'Next action deleted.', id: removed.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
