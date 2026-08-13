# TrailMark — Professional Journey Platform

A full-stack web app for organizing every project, certification, internship,
hackathon, and achievement into one searchable, visual professional journey —
and sharing it as a digital resume via a QR code.

```
trailmark/
├── backend/     Node.js + Express REST API (JWT auth, JSON-file database, full CRUD, validation)
└── frontend/    React 18 + Vite SPA (React Router, recharts, QR code sharing)
```

## Quick start

**1. Backend**
```bash
cd backend
npm install
npm start          # runs on http://localhost:5000
```

**2. Frontend** (in a second terminal)
```bash
cd frontend
npm install
npm run dev         # runs on http://localhost:5173, proxies /api to :5000
```

Open http://localhost:5173, sign up, and start adding milestones.

For a production build:
```bash
cd frontend && npm run build && npm run preview
```

## Database

TrailMark persists to a single JSON file (`backend/data/db.json`) rather than
a full DBMS, but it is **not** scattered `fs` calls throughout the codebase —
every route goes through one connection module and a schema-defined model
layer, the same shape a real database integration would take:

- **`backend/config/db.js`** — the "connection" layer. `connectDB()` loads
  the file into memory once at startup and logs a connection line (record
  counts, file path); `getDB()`/`saveDB()` are the only way routes read or
  persist data.
- **`backend/models/`** — one file per collection (`User.js`, `Milestone.js`,
  `NextAction.js`), each documenting its schema (field names, types,
  constraints) and exposing a `create*()` factory that always produces a
  correctly-shaped record.
- **`backend/utils/validate.js`** — server-side validation enforced on every
  write (required fields, category/status enums, date format and ordering,
  URL format, GPA range, foreign-key-style ownership checks), independent of
  whatever the frontend already checked.
- Every route performs real **CRUD**: Create (`POST`), Read (`GET`), Update
  (`PUT`), Delete (`DELETE`), scoped to `req.user.id` so one user can never
  read or modify another user's records.

## What's inside

**Backend (`/backend`)**
- `server.js` — Express app, DB connection, middleware, route wiring, request logging
- `routes/` — `auth` (incl. academic profile + public share toggle), `milestones` (full CRUD, search/filter, evidence filter, per-file removal), `upload` (streamed downloads), `documents` (flattened file list), `next-actions` (CRUD to-dos), `upcoming` (deadlines + due dates, bucketed), `analytics`, `public` (unauthenticated share page)
- `middleware/` — JWT auth guard, Multer file-type/size validation, centralized error handling
- `models/` — schema definitions + factory functions for User, Milestone, NextAction
- `config/db.js` — the JSON-file "database connection" layer
- `utils/bufferUtil.js` — Buffer-based SHA-256 content hashing for duplicate-file detection
- `utils/streamUtil.js` — `createReadStream`/`createWriteStream` for automatic backups and streamed downloads
- `utils/dedupUtil.js` — cross-milestone duplicate file lookup
- `utils/validate.js` — all server-side validation rules
- `data/db.json` — the database file
- `uploads/` — uploaded files, with a `_backup/` subfolder populated by the stream utilities

**Frontend (`/frontend`)**
- React Router SPA: Login, Signup, Dashboard, Milestones (search/filter/CRUD), Milestone detail/add/edit,
  Documents, Upload, Upcoming, Analytics, Profile, public share page, custom 404 — all client-side routed
- `context/AuthContext.jsx` — auth state (JWT stored in localStorage), `context/ToastContext.jsx` — notifications
- `components/` — Navbar, Sidebar, Footer, MilestoneCard, FilterPanel, SearchBar, Charts (recharts),
  DataTable, ProfileCard, ContributionHeatmap, FileViewer, ConfirmDialog
- `styles/global.css` — the design system

## Features

- **Milestones** — full CRUD across 12 categories, with search, filtering (including "missing evidence"), and sorting.
- **File uploads** — always attach directly to a milestone (no orphan "where did it go" uploads), with type/size validation, duplicate detection by content hash, and per-file removal.
- **Documents** — every file across every milestone, searchable/filterable in one table, with view/download/delete.
- **Next Actions & Upcoming** — simple to-dos (optionally linked to a milestone and a due date) combined with milestone deadlines into one overdue/due-soon/upcoming/completed timeline.
- **Analytics** — career snapshot, achievement distribution, a journey heatmap (start/end dates dark, overlapping periods medium, in-between light), a combined monthly/yearly career-progress chart, top skills & technologies, and evidence completeness — all actually useful to a student, nothing decorative.
- **Digital resume sharing** — course, year of study, semester-wise GPA (CGPA auto-computed), and a public QR-code link recruiters/faculty can open with no login.

## Notes

- Data persists to `backend/data/db.json` — delete its contents (reset to
  `{"users":[],"milestones":[],"nextActions":[]}`) to start fresh.
- Uploaded files live in `backend/uploads/`; the app also writes backup copies to
  `backend/uploads/_backup/`.
- Update `backend/.env` to change the JWT secret/port before deploying anywhere real.
