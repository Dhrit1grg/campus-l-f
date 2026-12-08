# Findly Campus

Findly Campus is a full-stack campus lost-and-found platform built with **React 19**, **Vite**, **Express 5**, **MongoDB**, and **Socket.IO**. Students and staff can report lost or found items in under 60 seconds, receive ranked smart matches, prove ownership safely using hidden details and 6-digit handover codes, and coordinate returns with the campus security desk.

## Features
- **4-Step Report Wizard**: Autosaved draft, live match suggestions as you type, up to 4 Sharp-processed WebP photos (EXIF stripped), and hidden `privateDetails` for found items.
- **Smart Matching v2**: Weighted scoring across category, color, campus-zone graph distance, date overlap, and synonym-aware text similarity, with explainable breakdowns and permanent dismissal.
- **Proof-of-Ownership Claims**: Multiple competing claims, side-by-side proof review, 6-digit handover codes, and per-claim chat.
- **Real-Time Notifications**: Socket.IO in-app alerts, unread badge, and email notifications respecting user preferences.
- **Security Desk & Admin Console**: Custody queue with CSV export, aggregated analytics, abuse moderation, user role management, and audit logs.
- **PWA & Accessibility**: Light/dark themes, mobile bottom navigation, offline fallback, and keyboard shortcuts (`/` to search, `n` for new report).

## Local Setup
1. Install **Node.js 20.19+ or 22.12+** and **MongoDB**.
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and a 24+ char `JWT_SECRET`.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Seed demo accounts and sample reports:
   ```bash
   npm run seed
   ```
5. Start the client and API together:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.

### Demo Credentials
- **Student**: `demo@campus.edu` / `Demo@123` (also `riya@campus.edu`, `kabir@campus.edu` / `Campus@123`)
- **Security Desk**: `security@campus.edu` / `Security@123`
- **Admin**: `admin@campus.edu` / `Admin@123`

## Scripts
- `npm run dev` — Run React client (`5173`) and Express API (`4000`) concurrently.
- `npm run lint` — Run ESLint across the workspace.
- `npm test` — Run all server (Vitest + Supertest + MongoMemoryServer) and client (Vitest + Testing Library) tests.
- `npm run build` — Build the production client into `client/dist/`.
- `npm start` — Run the production Express server (serves API + `client/dist/`).

## Deployment
- **Database**: MongoDB Atlas (`MONGODB_URI`).
- **API + Static Client**: Deploy on Render, Railway, or Fly.io (`npm install && npm run build && npm start`), setting `NODE_ENV=production`, `JWT_SECRET`, `MONGODB_URI`, and `CLIENT_ORIGIN`.
- **Docs**: See [docs/API.md](docs/API.md), [docs/SETUP.md](docs/SETUP.md), [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), and [docs/DECISIONS.md](docs/DECISIONS.md).
