// routes/upcoming.js
// Combines two sources into one "Upcoming" timeline:
//   1. Next Actions with a due date
//   2. Milestones that are still ongoing/planned and have an end date
//      (treated as "finish by" deadlines)
// Each item is bucketed into overdue / due_soon / upcoming / completed so
// the frontend can render a simple, non-calendar list.
const express = require('express');
const { getDB } = require('../config/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

const DAY_MS = 24 * 60 * 60 * 1000;
const DUE_SOON_WINDOW_DAYS = 7;

function bucketFor(dateStr, isDone) {
  if (isDone) return 'completed';
  if (!dateStr) return 'upcoming';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dateStr);
  if (Number.isNaN(due.getTime())) return 'upcoming';
  const diffDays = Math.round((due - today) / DAY_MS);
  if (diffDays < 0) return 'overdue';
  if (diffDays <= DUE_SOON_WINDOW_DAYS) return 'due_soon';
  return 'upcoming';
}

router.get('/', authRequired, (req, res, next) => {
  try {
    const db = getDB();
    const actions = db.nextActions.filter((a) => a.userId === req.user.id);
    const milestones = db.milestones.filter(
      (m) => m.userId === req.user.id && ['ongoing', 'planned'].includes(m.status) && m.endDate
    );

    const items = [];

    actions.forEach((a) => {
      items.push({
        id: a.id,
        type: 'action',
        title: a.title,
        date: a.dueDate || '',
        bucket: bucketFor(a.dueDate, a.status === 'completed'),
        linkedMilestoneId: a.linkedMilestone || null,
      });
    });

    milestones.forEach((m) => {
      items.push({
        id: m.id,
        type: 'milestone',
        title: m.title,
        date: m.endDate || '',
        bucket: bucketFor(m.endDate, false),
        linkedMilestoneId: m.id,
      });
    });

    const order = { overdue: 0, due_soon: 1, upcoming: 2, completed: 3 };
    items.sort((a, b) => {
      if (order[a.bucket] !== order[b.bucket]) return order[a.bucket] - order[b.bucket];
      return (a.date || '9999').localeCompare(b.date || '9999');
    });

    const counts = items.reduce(
      (acc, i) => {
        acc[i.bucket] = (acc[i.bucket] || 0) + 1;
        return acc;
      },
      { overdue: 0, due_soon: 0, upcoming: 0, completed: 0 }
    );

    res.json({ items, counts });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
