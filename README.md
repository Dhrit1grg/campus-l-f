# Findly Campus — Phase 2

A React + Express + MongoDB version of the Phase 1 campus lost-and-found prototype. It includes authenticated accounts, server-side match scoring, live report suggestions, photo uploads, and a claim workflow.

## Run it locally

1. Install Node.js 20.19+ (or 22.12+) and npm. Vite 8 needs one of these supported Node versions. The project also needs a MongoDB database. [Vite setup requirements](https://vite.dev/guide/)
2. Start MongoDB locally, or create a MongoDB Atlas database and copy its connection string.
3. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` to your database address. Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and paste it into `JWT_SECRET`.
4. From this project folder, install dependencies:

   ```bash
   npm install
   ```

5. Load example users and reports:

   ```bash
   npm run seed
   ```

6. Start the React site and API together:

   ```bash
   npm run dev
   ```

7. Open `http://localhost:5173` and sign in with `demo@campus.edu` / `Demo@123`.

The other local sample accounts are `riya@campus.edu` and `kabir@campus.edu`, each with password `Campus@123`. These are development-only credentials. Do not publish the seeded accounts or reuse their passwords in a deployed app.

To make a production frontend build, run `npm run build`. Then set production environment values and run `npm start`; Express serves `client/dist` and the API from the same origin.

## What happens in the app

1. **Sign in or register.** Express hashes new passwords and sets a signed JWT in an HTTP-only cookie. React asks `/api/auth/me` whether the session is valid.
2. **Write a report.** The controlled React form holds each field in state. The date can be a range for cases where a student is unsure of the exact day. The optional photo is uploaded with the report.
3. **See live suggestions.** React Context holds the current draft and suggestions. It waits briefly after edits, sends the draft to the API, and cancels stale requests. The preview route scores the draft without saving it.
4. **Publish.** `POST /api/items` validates the form again, takes the reporter ID from the JWT, saves the MongoDB document, and returns ranked matches.
5. **Claim and return an item.** A signed-in student can claim an open found report. Its reporter verifies the claim, then confirms the return to close the report. Each transition is checked by the API.

## Matching algorithm

The server considers only open lost-versus-found pairs. The weighted score is:

| Signal | Weight | How the score is calculated |
| --- | ---: | --- |
| Category | 30% | Exact category match |
| Color | 20% | Exact match; partial credit for Multicolor |
| Campus zone | 20% | Shortest path in the campus-zone graph |
| Date | 15% | Full credit when the reported date ranges overlap; lower credit as the gap grows |
| Description | 15% | Jaccard overlap of normalized, stop-word-filtered title and description tokens |

The graph in `server/src/services/matcher.js` is a sample campus map. Replace its adjacency list with the real paths between your campus zones. Each response includes the total and per-signal scores so the UI can explain the ranking.

## Main API routes

All item routes require a signed-in user.

| Method and path | Purpose |
| --- | --- |
| `POST /api/auth/register` | Create an account |
| `POST /api/auth/login` | Start a session |
| `GET /api/auth/me` | Restore the current session |
| `POST /api/auth/logout` | End the session |
| `GET /api/items` | Browse open and in-progress reports |
| `GET /api/items/mine` | Get the signed-in user’s reports |
| `POST /api/items` | Validate and publish a report with an optional photo |
| `POST /api/items/matches/preview` | Score an unsaved form draft for live suggestions |
| `GET /api/items/:id/matches` | Get ranked matches for a saved report |
| `GET /api/items/matches/all` | Get ranked open lost/found pairs for the matches screen |
| `POST /api/items/:id/claim` | Claim an open found report |
| `POST /api/items/:id/verify` | Reporter verifies a claim |
| `POST /api/items/:id/close` | Reporter confirms return and closes the report |
| `DELETE /api/items/:id` | Reporter deletes their own open report |

The item state transitions are enforced as `open → claimed → verified → closed`. The API uses conditional MongoDB updates so a report can only move from its expected current state.

## Folder guide

- `client/src/components/` — sign-in, report form, item cards, match explanations, and dashboard screens.
- `client/src/context/` — current user, report lists, and live suggestion state.
- `client/src/api.js` — shared browser-to-API requests.
- `server/src/models/` — Mongoose `User` and `Item` schemas.
- `server/src/routes/` — authentication and item API endpoints.
- `server/src/services/matcher.js` — weighted scorer and campus-zone graph.
- `server/src/middleware/requireAuth.js` — JWT session check.
- `server/src/scripts/seed.js` — repeatable local demo data setup.
- `client/src/styles.css` and `client/src/landing.css` — styles carried over from Phase 1; `phase2.css` adds the responsive React app layout.

## Phase 1 data

Phase 1 reports and demo accounts live in each browser’s LocalStorage. This project starts with an empty MongoDB database, so it does not silently copy local browser data. Keep/export any Phase 1 data you need before switching. Do not migrate the old plaintext passwords; users should create new Phase 2 accounts.
