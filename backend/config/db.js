// config/db.js
// TrailMark's persistence layer. The project uses a JSON file as its
// database rather than a full DBMS, but it is still accessed through a
// single connection module (this file) rather than scattered fs calls:
// routes never touch the file directly, they go through getDB()/saveDB(),
// the same way they would go through a MongoDB/Mongoose connection.
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');
const EMPTY_DB = { users: [], milestones: [], nextActions: [] };

let cache = null;

function connectDB() {
  if (!fs.existsSync(path.dirname(DB_PATH))) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(EMPTY_DB, null, 2), 'utf-8');
  }

  try {
    cache = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
  } catch (err) {
    throw new Error(`Failed to read database file at ${DB_PATH}: ${err.message}`);
  }

  // Guard against a partially-shaped file (e.g. from an older version)
  Object.keys(EMPTY_DB).forEach((key) => {
    if (!Array.isArray(cache[key])) cache[key] = [];
  });

  console.log(
    `Database connected -> ${DB_PATH} (${cache.users.length} users, ${cache.milestones.length} milestones, ${cache.nextActions.length} next actions)`
  );
  return cache;
}

function getDB() {
  if (!cache) throw new Error('Database not connected. Call connectDB() before handling requests.');
  return cache;
}

function saveDB() {
  if (!cache) throw new Error('Database not connected.');
  fs.writeFileSync(DB_PATH, JSON.stringify(cache, null, 2), 'utf-8');
}

module.exports = { connectDB, getDB, saveDB, DB_PATH };
