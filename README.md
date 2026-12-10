# Findly Campus

**Findly Campus** is a full-stack campus lost-and-found platform built with **React 19**, **Vite**, **Express 5**, **MongoDB**, and **Socket.IO**. Students, campus security, and administrators can report lost or found items, receive ranked smart matches, verify ownership in real-time multi-party chat, complete QR/6-digit handover pickups, and manage campus custody end-to-end.

---

## Core Features

### For Students
- **5-Step Report Wizard**: Autosaved local draft, live match preview while typing, up to 4 Sharp-processed WebP photos (EXIF stripped), optional hidden `privateDetails`, date-range validation, and post-submit instant match recommendations + nearest Security Desk drop-off guidance.
- **Browse, Date Range & Watchlist**: Filter active reports by keyword, type (`lost` / `found`), category pills, color, campus zone, status (`open` / `claimed` / `returned`), and **From / To date range**; bookmark items into a personal **Saved** watchlist.
- **Saved Search Alerts**: Save any Browse filter or keyword as a watch alert and receive real-time in-app notifications when matching reports are posted; manage or re-run alerts in **My Reports → Alerts**.
- **Interactive Campus Map & Hotspots**: Visual campus building map with hotspot heat-tinting, busiest-zone chips, and nearest Security Desk location, hours, and walking directions per zone.
- **Smart Matching v2**: Weighted scoring across category, color, campus-zone graph distance, date overlap, and synonym-aware text similarity, with explainable score breakdowns plus **Saved** and **Dismissed** tabs.
- **Live Verification Chat, Filters & QR Handover**: Claiming a found item opens a real-time Socket.IO chat with the finder, campus security, and admins featuring photo attachments (up to 2 per message with lightbox preview), typing indicators, `✓✓ Seen` / `✓ Sent` read receipts, dispute escalation, 6-digit handover codes, and scannable **QR handover passes**. Filter and sort claims by keyword, status (`active`, `pending`, `proof_submitted`, `approved`, `handed_over`, `rejected`, `cancelled`, `escalated`), or priority, with live background sync.
- **My Reports Bulk Actions & Flyers**: Multi-select reports to **Mark returned**, **Renew +30d**, or **Delete** in bulk; generate print-ready **Lost/Found Campus Flyers** with embedded QR codes.

### For Security Desk (`security` & `admin` roles)
- **Tabbed Custody & Handover Workspace**: 4 clickable KPI summary cards (**In custody**, **With finder**, **Pending verification**, **Ready for handover**) and 3 dedicated tabs (**Custody & intake**, **Verification queue**, **Handover desk**) with a 2-column custody grid, **Aging 14d+** filter, internal **shift notes**, and instant 6-digit / QR handover confirmation.
- **Walk-In & Room Sweep Batch Intake**: Log physical walk-in items directly into custody (`POST /api/security/walk-in`) or log up to 25 items at once via **Room sweep batch** (`POST /api/security/walk-in/batch`), automatically running smart matching on every item.
- **Printable Custody QR Stickers & CSV Export**: Generate printable QR custody tag labels (`#SEC-104`) and export custody/handover logs as CSV (`/api/security/log.csv`).

### For Administrators (`admin` role)
- **Analytics & All Reports Console**: Live counts for active users, reports, returned items, return rate, active claims, custody items, and open flags; search/filter all campus reports with single or bulk status updates.
- **User Management & Activity Inspector**: Search users, update roles (`user` / `security` / `admin`), suspend/activate accounts, and **Inspect** any user's reports, claims, and flags in a single modal.
- **Moderation, Zones & Categories Editor**: Review flagged reports with attached item previews/thumbnails; create, toggle active status, and edit **Campus Zones** (including neighboring zones for Smart Matcher distance scoring) and **Categories**.
- **Campus-Wide Broadcast, CSV Exports & Audit Log**: Send real-time announcement notifications to all active users, export **Items** or **Claims** CSVs (`/api/admin/export.csv`), and filter paginated audit logs by action.

### Platform & UX
- **Resilient Media & Loading UX**: Branded `PageLoader`, top navigation progress bar, compact `InlineLoader` pills for background updates, structured page skeletons, a lost-and-found themed **404 page**, and automatic category-specific SVG fallback placeholders if an item image fails to load.
- **PWA, Themes & Multi-Device Security**: Light/dark/system themes, mobile bottom navigation (with direct **Claims** access), offline shell fallback, and **Sign out all devices** (`POST /api/auth/logout-all`).

---

## Local Setup

### Option A: Zero-Config Live Preview (In-Memory MongoDB)
Great for local demos without installing MongoDB:
```bash
npm install
npm run dev:preview
```
Starts an in-memory MongoDB instance, seeds demo data, and launches Vite (`http://localhost:5173`) + Express (`http://localhost:4000`).

### Option B: Persistent Local / Atlas MongoDB
1. Install **Node.js 20.19+ or 22.12+** and **MongoDB** (or MongoDB Atlas).
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a 24+ character `JWT_SECRET`.
3. Install dependencies and seed demo data:
   ```bash
   npm install
   npm run seed
   ```
4. Start the client and API concurrently:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.

### Demo Credentials
`npm run seed` populates 30 realistic lost and found items with photos, security custody entries, active claims, live chat messages, and notifications:
- **Student**: `demo@campus.edu` / `Demo@123` (also `riya`, `kabir`, `ananya`, `rohan`, `meera` `@campus.edu` / `Campus@123`)
- **Security Desk**: `security@campus.edu` / `Security@123`
- **Admin**: `admin@campus.edu` / `Admin@123`

---

## Scripts
- `npm run dev` — Run React client (`5173`) and Express API (`4000`) concurrently.
- `npm run dev:preview` — Start an in-memory MongoDB, seed demo data, and run client + API.
- `npm run seed` — Seed sample users, zones, categories, items, matches, and claims.
- `npm run lint` — Run ESLint across the entire monorepo.
- `npm test` — Run all server (`vitest` + `supertest` + `mongodb-memory-server`) and client (`vitest` + Testing Library) tests.
- `npm run build` — Build the production client bundle into `client/dist/`.
- `npm start` — Run the production Express server (serves API + `client/dist/`).

---

## Project Structure
- `client/` — React 19 + Vite frontend (`src/pages/`, `src/components/`, `src/api/`, `src/hooks/`, `src/styles/`).
- `server/` — Express 5 + Mongoose + Socket.IO backend (`src/controllers/`, `src/models/`, `src/routes/`, `src/services/`, `src/validators/`, `src/jobs/`).
- `server/tests/` & `client/tests/` — Automated API integration, matcher unit, and UI smoke tests.
- `docs/` — Additional docs ([API.md](docs/API.md), [SETUP.md](docs/SETUP.md), [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), [DECISIONS.md](docs/DECISIONS.md)).
