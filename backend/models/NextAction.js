// models/NextAction.js
// Schema definition for the "nextActions" collection — simple student
// to-do items ("Upload certificate", "Update resume"), optionally linked
// to a milestone and/or a due date.
const { v4: uuidv4 } = require('uuid');

const NEXT_ACTION_SCHEMA = {
  id: 'string (uuid, primary key)',
  userId: 'string (uuid, foreign key -> users.id)',
  title: 'string, required, max 200 chars',
  dueDate: 'string YYYY-MM-DD | ""',
  status: 'one of "pending" | "completed"',
  linkedMilestone: 'string (uuid, foreign key -> milestones.id) | null',
  createdAt: 'ISO date string',
  updatedAt: 'ISO date string',
};

function createNextAction({ userId, title, dueDate, status, linkedMilestone }) {
  const now = new Date().toISOString();
  return {
    id: uuidv4(),
    userId,
    title,
    dueDate: dueDate || '',
    status: status || 'pending',
    linkedMilestone: linkedMilestone || null,
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = { NEXT_ACTION_SCHEMA, createNextAction };
