# TrailMark — Full Functionality Testing Guide

A step-by-step checklist to manually verify every feature of the application.
Work through the sections in order — later sections depend on data created
in earlier ones.

---

## 0. Setup

- [ ] **Start the backend**
  ```bash
  cd backend && npm install && npm start
  ```
  Expected console output: `Database connected -> .../data/db.json (...)` then `TrailMark API running on http://localhost:5000`

- [ ] **Start the frontend** (new terminal)
  ```bash
  cd frontend && npm install && npm run dev
  ```

- [ ] Open `http://localhost:5173` — should redirect to `/login`.

---

## 1. Authentication

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 1.1 | Signup — happy path | Fill name/email/password (≥6 chars) at `/signup` | Redirected to Dashboard |
| 1.2 | Signup — validation | Leave fields blank / bad email / short password | Inline errors, no request sent |
| 1.3 | Signup — duplicate email | Sign up again with the same email | Toast: "already exists" (409) |
| 1.4 | Login — happy/wrong password | Correct vs incorrect password | Success vs 401 toast |
| 1.5 | Logout | Avatar menu → Log out | Redirected to `/login`, token cleared from localStorage |
| 1.6 | Session persistence | Refresh while logged in | Stays logged in |
| 1.7 | Protected route redirect | Visit `/dashboard` while logged out | Redirected to `/login` |

## 2. Profile & Digital Resume

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 2.1 | Edit profile | Change name/bio, save | Toast success, persists after refresh |
| 2.2 | Academic details | Enter course, year, a few semester GPAs | "Calculated CGPA" updates live as you type |
| 2.3 | Save academic details | Click "Save academic details" | Persists after refresh |
| 2.4 | Add/remove semesters | Use "+ Add semester" / "✕" | Rows add/remove; can't remove the last row |

## 3. Milestone CRUD

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 3.1 | Create — minimal | Title + category only | Created, redirected to detail page |
| 3.2 | Create — full | Fill every field incl. dates, links, files | All fields show correctly on detail page |
| 3.3 | Create — validation | Empty title / bad category / end date before start date / malformed URL | Each rejected with a clear error (test via UI and note the equivalent 400 from the API) |
| 3.4 | Edit | Change fields, save | Detail page reflects changes |
| 3.5 | Delete | From the detail page → Delete → confirm | Removed; redirected to Milestones list |
| 3.6 | **No delete button on the list page** | Go to `/milestones` | Cards show only their category badge — no delete button covering it. Delete only exists on the detail page. |
| 3.7 | Sort correctness | Create milestones with a clear date spread (including one with no date) | "Newest first" and "Oldest first" both order correctly; the undated one always sinks to the bottom |

## 4. File Uploads, Duplicates & Removal

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 4.1 | Valid types | Upload image/PDF/Word/PPT/ZIP/video | All accepted |
| 4.2 | Invalid type | Upload a `.txt` or `.exe` | Rejected (400) |
| 4.3 | Duplicate detection | Attach the same file (byte-identical) to two different milestones | Second upload shows a toast naming the milestone it already exists on |
| 4.4 | Remove a file — from Edit form | Edit a milestone with files attached → "Currently attached files" → Remove | File disappears immediately, confirmed by refreshing |
| 4.5 | Remove a file — from Detail page | Milestone detail → Supporting evidence → Remove | Same result |
| 4.6 | Download works | Click "Download" on any file | File downloads correctly — **not** a JSON "Authentication required" error page |

## 5. Upload Page (attach-to-milestone flow)

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 5.1 | Attach files | Go to `/upload`, pick a milestone from the dropdown, choose files, upload | Confirmation panel shows "N file(s) attached to '<title>'" with **View Milestone** and **View in Documents** buttons |
| 5.2 | File appears in Documents immediately | Click "View in Documents" after 5.1 | The just-uploaded file is listed |
| 5.3 | No milestones yet | Test with a brand-new account | Message directs you to create a milestone first |

## 6. Documents Section

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 6.1 | Aggregation | Go to `/documents` | Every file across every milestone is listed, with type/size/upload date/milestone |
| 6.2 | Search | Type part of a filename or milestone title | List filters live |
| 6.3 | Filter by type | Select "PDF", "Image", etc. | Only matching files shown |
| 6.4 | Sortable columns | Click a column header | Rows re-sort; click again to reverse |
| 6.5 | Actions | Download / View / Delete on a row | Each works; Delete asks for confirmation first |

## 7. Evidence Filtering (Dashboard → Milestones deep link)

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 7.1 | Dashboard banner | Create at least one milestone with no files, go to `/dashboard` | Banner reads "X/Y milestones have evidence" and "Z need evidence → View them" |
| 7.2 | Click-through filters correctly | Click "→ View them" | Lands on `/milestones?evidence=missing`, showing **only** milestones with zero files, with a banner explaining the filter |
| 7.3 | Manual evidence filter | On `/milestones`, use the "Any evidence / Has evidence / Missing evidence" dropdown | Filters correctly either way |

## 8. Dashboard — Clickable Categories

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 8.1 | Category cards are clickable | On `/dashboard`, click a category card (e.g. "Projects") | Navigates to `/milestones?category=Project`, filtered correctly, with a banner |
| 8.2 | Drill into a milestone | From that filtered list, click a card | Opens the individual milestone detail page |

## 9. Next Actions & Upcoming

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 9.1 | Add a next action | `/upcoming` → fill title (+ optional due date/linked milestone) → Add | Appears in "Your next actions" list |
| 9.2 | Mark complete | Check the checkbox next to an action | Strikethrough applied; moves to the "Completed" bucket in the Timeline |
| 9.3 | Delete | Click Delete → confirm | Removed |
| 9.4 | Overdue bucket | Add an action with a past due date | Appears under "Overdue" with a ⚠ |
| 9.5 | Due soon bucket | Add an action due within 7 days | Appears under "Due soon" |
| 9.6 | Upcoming bucket | Add an action due more than 7 days out | Appears under "Upcoming" |
| 9.7 | Milestone deadlines included | Set a milestone's status to "ongoing" or "planned" with an end date | It appears in the same Timeline as a "Milestone deadline" entry, correctly bucketed |
| 9.8 | Linked milestone navigates | Click a linked item's title | Opens that milestone's detail page |

## 10. Journey Heatmap

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 10.1 | Start/end dates darkest | Create a milestone with a start and end date | Both boundary days are the darkest shade |
| 10.2 | In-between lighter | Same milestone, span of several days | Days strictly between start/end are a lighter shade |
| 10.3 | Overlap = medium shade | Create two milestones whose date ranges overlap | The overlapping days render at a **medium** shade — darker than a normal in-between day, lighter than a start/end day |
| 10.4 | Tooltip semantics | Hover over any colored square | Tooltip/label says things like "Milestone start/end date", "Overlapping achievement periods", or "Achievement period" — never implies daily work |
| 10.5 | Legend | Check the legend under the heatmap | Shows all four states: No activity / Achievement period / Overlapping periods / Start-end date |

## 11. Analytics

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 11.1 | Career snapshot | `/analytics` | Total Milestones, Evidence %, Portfolio % stat cards |
| 11.2 | Achievement distribution | Scroll down | Table + pie chart of category counts; category names link to filtered Milestones |
| 11.3 | Journey heatmap present | Scroll down | Same heatmap as Dashboard/Section 10 |
| 11.4 | Career progress toggle | Click "Monthly" / "Yearly" | Chart switches between a 12-month bar chart and a cumulative yearly line chart |
| 11.5 | Yearly growth never declines | Add milestones across 2+ years | The yearly line only trends up or flat, never down |
| 11.6 | Undated milestones excluded | Create a milestone with no date | Doesn't appear as "Unknown" on the yearly chart; a note states how many are excluded |
| 11.7 | Skills & Technologies | Scroll down | Two side-by-side bar charts, deduplicated case-insensitively (e.g. "React" and "react" merge) |
| 11.8 | Evidence completeness | Scroll down | Shows % documented, counts with/without evidence, and a "View missing evidence" button that deep-links correctly |
| 11.9 | Upcoming preview | Scroll to bottom | Shows top upcoming items with a "View all" link to `/upcoming` |
| 11.10 | Nothing removed items are gone | Check the whole page | No Dev Console, no Activity Feed, no Organization chart, no Buffer fingerprint UI, no Export Report button, no "Recent milestones" panel anywhere in the app |

## 12. Security / Validation Spot-Checks

| # | Test | Steps | Expected Result |
|---|------|-------|------------------|
| 12.1 | Cross-user file access | Log in as User B, try to fetch/download a file that belongs to User A (find the filename via Documents as User A first) | 404, not the file |
| 12.2 | Malformed ID | Manually visit `/milestones/not-a-real-id` while logged in | Handled gracefully (error, not a crash) |
| 12.3 | Bad next-action link | Try creating a next action with a `linkedMilestone` that isn't yours (only testable via API/devtools) | Rejected with 400 |
| 12.4 | Ownership on delete | Confirm you can only delete/edit your own milestones and next actions | Attempting another user's ID returns 404 |

## Quick Reference — What Proves Each Requirement Works

| Requirement | Where to check |
|---|---|
| Heatmap 3-tier coloring | Section 10 |
| Evidence deep-link with counts | Section 7 |
| Clickable dashboard categories | Section 8 |
| Documents section | Section 6 |
| Clear upload destination | Section 5 |
| Next Actions | Section 9 |
| Upcoming (overdue/due soon/upcoming/completed) | Section 9 |
| Focused analytics | Section 11 |
| Removed features are gone | 11.10 |
| Combined Career Progress chart | 11.4 |
| Server-side validation | 3.3, 12.x |
| Real CRUD + JSON database connectivity | Section 3, `config/db.js` console log at startup |
