// models/Milestone.js
// Schema definition for the "milestones" collection.
const { v4: uuidv4 } = require('uuid');

const MILESTONE_SCHEMA = {
  id: 'string (uuid, primary key)',
  userId: 'string (uuid, foreign key -> users.id)',
  title: 'string, required, max 200 chars',
  category: 'string, required, one of CATEGORIES (see utils/validate.js)',
  description: 'string, default "", max 5000 chars',
  organization: 'string, default ""',
  technologies: 'array of string',
  skills: 'array of string',
  tags: 'array of string',
  startDate: 'string YYYY-MM-DD | ""',
  endDate: 'string YYYY-MM-DD | ""  (must be >= startDate if both set)',
  status: 'one of "completed" | "ongoing" | "planned"',
  links: '{ github: string, demo: string, verification: string } — each a URL or ""',
  files: 'array of { filename, originalName, mimetype, size, contentHash, uploadedAt }',
  createdAt: 'ISO date string',
  updatedAt: 'ISO date string',
};

function createMilestone({ userId, title, category, description, organization, technologies, skills, tags, startDate, endDate, status, links, files }) {
  const now = new Date().toISOString();
  return {
    id: uuidv4(),
    userId,
    title,
    category,
    description: description || '',
    organization: organization || '',
    technologies: technologies || [],
    skills: skills || [],
    tags: tags || [],
    startDate: startDate || '',
    endDate: endDate || '',
    status: status || 'completed',
    links: { github: links?.github || '', demo: links?.demo || '', verification: links?.verification || '' },
    files: files || [],
    createdAt: now,
    updatedAt: now,
  };
}

module.exports = { MILESTONE_SCHEMA, createMilestone };
