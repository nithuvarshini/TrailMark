// utils/validate.js
// Centralized server-side validation. Frontend validation is a UX nicety;
// everything here is enforced again on the server because the frontend
// can always be bypassed (curl, Postman, a malicious client, etc).

const CATEGORIES = [
  'Project',
  'Certification',
  'Internship',
  'Workshop',
  'Hackathon',
  'Research Paper',
  'Competition',
  'Technical Event',
  'Award',
  'Volunteering',
  'Course',
  'Freelance Work',
];

const STATUSES = ['completed', 'ongoing', 'planned'];

const URL_RE = /^https?:\/\/[^\s]+$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidId(id) {
  return typeof id === 'string' && UUID_RE.test(id);
}

function isValidDateString(value) {
  if (!value) return true; // optional fields are allowed to be empty
  if (!DATE_RE.test(value)) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

function isValidUrl(value) {
  if (!value) return true; // optional
  return URL_RE.test(value.trim());
}

function isNonEmptyString(value, maxLen = 200) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLen;
}

// Validates the fields of a milestone create/update payload. Returns an
// array of human-readable error strings; an empty array means the payload
// is valid. Every field is optional here EXCEPT on create, where the route
// itself enforces title/category presence — this function focuses on
// "if present, is it well-formed", so it can be reused for both create and
// partial updates.
function validateMilestonePayload(body, { requireTitleCategory = false } = {}) {
  const errors = [];

  if (requireTitleCategory) {
    if (!isNonEmptyString(body.title, 200)) errors.push('Title is required and must be under 200 characters.');
    if (!body.category || !CATEGORIES.includes(body.category)) {
      errors.push(`Category is required and must be one of: ${CATEGORIES.join(', ')}.`);
    }
  } else {
    if (body.title !== undefined && !isNonEmptyString(body.title, 200)) {
      errors.push('Title must be a non-empty string under 200 characters.');
    }
    if (body.category !== undefined && body.category !== '' && !CATEGORIES.includes(body.category)) {
      errors.push(`Category must be one of: ${CATEGORIES.join(', ')}.`);
    }
  }

  if (body.status !== undefined && body.status !== '' && !STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${STATUSES.join(', ')}.`);
  }

  if (body.startDate !== undefined && !isValidDateString(body.startDate)) {
    errors.push('Start date must be a valid date in YYYY-MM-DD format.');
  }
  if (body.endDate !== undefined && !isValidDateString(body.endDate)) {
    errors.push('End date must be a valid date in YYYY-MM-DD format.');
  }
  if (body.startDate && body.endDate && isValidDateString(body.startDate) && isValidDateString(body.endDate)) {
    if (body.endDate < body.startDate) errors.push('End date cannot be before start date.');
  }

  ['githubLink', 'demoLink', 'verificationLink'].forEach((field) => {
    if (body[field] !== undefined && body[field] !== '' && !isValidUrl(body[field])) {
      errors.push(`${field} must be a valid http(s) URL.`);
    }
  });

  if (body.description !== undefined && typeof body.description === 'string' && body.description.length > 5000) {
    errors.push('Description must be under 5000 characters.');
  }

  return errors;
}

function validateNextActionPayload(body, { requireTitle = false } = {}) {
  const errors = [];
  if (requireTitle && !isNonEmptyString(body.title, 200)) {
    errors.push('Title is required and must be under 200 characters.');
  } else if (body.title !== undefined && !isNonEmptyString(body.title, 200)) {
    errors.push('Title must be a non-empty string under 200 characters.');
  }
  if (body.dueDate !== undefined && body.dueDate !== '' && !isValidDateString(body.dueDate)) {
    errors.push('Due date must be a valid date in YYYY-MM-DD format.');
  }
  if (body.status !== undefined && !['pending', 'completed'].includes(body.status)) {
    errors.push('Status must be "pending" or "completed".');
  }
  if (body.linkedMilestone !== undefined && body.linkedMilestone !== '' && !isValidId(body.linkedMilestone)) {
    errors.push('linkedMilestone must be a valid milestone id.');
  }
  return errors;
}

function validateSemesters(semesters) {
  const errors = [];
  if (!Array.isArray(semesters)) return errors;
  semesters.forEach((s, i) => {
    if (s.gpa === '' || s.gpa === null || s.gpa === undefined) return;
    const n = Number(s.gpa);
    if (Number.isNaN(n) || n < 0 || n > 10) {
      errors.push(`Semester ${i + 1}: GPA must be a number between 0 and 10.`);
    }
  });
  return errors;
}

module.exports = {
  CATEGORIES,
  STATUSES,
  isValidId,
  isValidDateString,
  isValidUrl,
  isNonEmptyString,
  validateMilestonePayload,
  validateNextActionPayload,
  validateSemesters,
};
