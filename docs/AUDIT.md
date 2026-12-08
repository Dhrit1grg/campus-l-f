# Findly Campus — Phase 1 Codebase Audit

This audit covers the initial Phase 2 prototype (`client/`, `server/`, `scripts/dev.js`) prior to the Phase 1 foundation refactor.

## 1. Dead Files & Repository Hygiene
- **`client/src/landing.css`**: Present in `client/src/` (10.3 KB) but never imported by `main.jsx` or any component.
- **`.DS_Store` files**: macOS metadata files present in `/`, `client/`, and `server/`.
- **Missing `.gitignore`**: Root repository lacks a `.gitignore` for `node_modules/`, `.env`, `dist/`, `uploads/*`, and OS files.
- **Missing code-quality tooling**: No ESLint, Prettier, or `.editorconfig` configuration.
- **No test suite**: Neither `server/` nor `client/` has unit, integration, or component tests.

## 2. Duplicated Logic & Inconsistent Naming
- **Hardcoded domain enums**: `CATEGORIES`, `COLORS`, `ZONES`, and `contactPreference` options are defined in `server/src/models/Item.js`, duplicated in `server/src/routes/items.js` (`allowedContact`), and hardcoded again in `client/src/components/Dashboard.jsx`, `ReportForm.jsx`, and `ItemCard.jsx`.
- **Duplicated date parsing**: `parseDay()` in `server/src/routes/items.js` duplicates UTC day parsing in `dayNumber()` inside `server/src/services/matcher.js`.
- **No-op helper**: `publicItem(item)` in `server/src/routes/items.js` simply returns `item` unchanged.
- **Mixed route & business logic**: `server/src/routes/auth.js` and `server/src/routes/items.js` combine HTTP routing, input validation, database queries, and file cleanup in single files without controllers or validators.

## 3. Security & Reliability Issues
- **Missing security middleware**: No `helmet`, no explicit `cors` policy, no `express-rate-limit` (leaving `/api/auth/login` and `/api/auth/register` unprotected against brute-force attempts), and no NoSQL injection sanitization (`mongo-sanitize`).
- **Unvalidated environment variables**: `server/src/server.js` checks `JWT_SECRET` ad-hoc at boot, while `auth.js` and `requireAuth.js` read `process.env.JWT_SECRET` directly. Importing `app.js` (e.g., in tests) bypasses validation.
- **Inconsistent error format & missing 404 handler**: Errors return `{ message }` instead of a structured `{ error: { code, message, details } }` envelope, and unknown `/api/*` paths fall through to the SPA HTML fallback instead of returning JSON `404`.
- **Path handling on upload deletion**: `DELETE /api/items/:id` resolves `item.photoUrl.replace('/uploads/', '')` without `path.basename()`.
- **No structured logging**: Uses `console.log` / `console.error` without request IDs or log levels.

## 4. Performance & UX Notes
- **`GET /api/items/matches/all`**: Performs an in-memory $O(N \times M)$ nested loop across up to 150 lost and 150 found items on every dashboard load.
- **Browser native dialogs**: `Dashboard.jsx` uses `window.confirm()` for report deletion.
- **Client API wrapper**: `client/src/api.js` expects `{ message }` on errors and does not handle structured `{ error: { code, message, details } }` envelopes yet.
