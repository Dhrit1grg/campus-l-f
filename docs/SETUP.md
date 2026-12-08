# Findly Campus — Local Setup Guide

## Prerequisites
- **Node.js 20.19+ or 22.12+** (required by Vite 8)
- **MongoDB** (local instance, Docker, or MongoDB Atlas)

## Quick Start (Local)
1. Copy the environment templates:
   - `server/.env.example` → `server/.env`
   - `client/.env.example` → `client/.env` (optional; Vite proxies `/api` and `/uploads` to `http://localhost:4000`)
2. Set `MONGODB_URI` and generate a `JWT_SECRET` (at least 24 characters) in `server/.env`:
   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```
3. Install dependencies from the repository root:
   ```bash
   npm install
   ```
4. Seed demo users and sample reports:
   ```bash
   npm run seed
   ```
5. Start both the API and React client:
   ```bash
   npm run dev
   ```
   - Web app: `http://localhost:5173`
   - API health: `http://localhost:4000/api/health`

## Docker Compose
Run MongoDB, the API server, and the Vite client together:
```bash
docker compose up
```

## Available Scripts
- `npm run dev` — Run client and server concurrently.
- `npm run lint` — Run ESLint across the workspace.
- `npm run format:check` — Check Prettier formatting.
- `npm test` — Run server and client Vitest suites.
- `npm run build` — Build the production client bundle into `client/dist/`.
- `npm run seed` — Populate demo accounts and sample items.
