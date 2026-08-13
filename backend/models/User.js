// models/User.js
// Schema definition for the "users" collection. TrailMark persists to a
// JSON file rather than a DBMS, but every record is still shaped and
// validated consistently through this module — the same role a Mongoose
// model would play, just without the DBMS underneath it.
const { v4: uuidv4 } = require('uuid');

// Canonical shape of a User document. Used for documentation and as the
// single source of truth for what fields exist on a user.
const USER_SCHEMA = {
  id: 'string (uuid, primary key)',
  name: 'string, required',
  email: 'string, required, unique, lowercase',
  passwordHash: 'string, required (bcrypt hash, never returned to clients)',
  bio: 'string, default ""',
  avatar: 'string, default ""',
  course: 'string, default "" — e.g. "MSc AIML"',
  yearOfStudy: 'string, default "" — e.g. "3rd Year"',
  semesters: 'array of { semester: string, gpa: number 0-10 }',
  cgpa: 'number 0-10 | null — computed as the mean of `semesters`',
  shareId: 'string (uuid) | null — public share link id, minted on first share',
  publicShareEnabled: 'boolean, default false',
  createdAt: 'ISO date string',
};

function createUser({ name, email, passwordHash }) {
  return {
    id: uuidv4(),
    name,
    email: email.toLowerCase().trim(),
    passwordHash,
    bio: '',
    avatar: '',
    course: '',
    yearOfStudy: '',
    semesters: [],
    cgpa: null,
    shareId: null,
    publicShareEnabled: false,
    createdAt: new Date().toISOString(),
  };
}

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

module.exports = { USER_SCHEMA, createUser, sanitizeUser };
