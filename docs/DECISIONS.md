# Architecture & Implementation Decisions

## Phase 1
1. **API Error Envelope Backward Compatibility**: Standardized all API errors to `{ error: { code, message, details } }` in `server/src/middleware/errorHandler.js` and `notFound.js`. Updated `client/src/api.js` to read `data?.error?.message || data?.message` so existing UI error messages continue working seamlessly.
2. **Express 5 + Mongo Sanitization**: Express 5 makes `req.query` a getter-only property on `IncomingMessage`, which causes `express-mongo-sanitize` to throw if it tries to reassign `req.query`. Implemented a lightweight recursive sanitizer middleware (`server/src/middleware/sanitize.js`) that strips `$`-prefixed and `.`-containing keys from `req.body`, `req.params`, and `req.query` values in place.
3. **Structured Logging**: Used `pino` + `pino-http` with `crypto.randomUUID()` request IDs. Pretty-printing is avoided as a runtime dependency to keep production lean; logs are JSON in production and concise in dev/test (silenced when `NODE_ENV === 'test'`).
4. **Vitest + `mongodb-memory-server`**: Selected `vitest` + `supertest` + `mongodb-memory-server` for server integration tests and `vitest` + `@testing-library/react` + `jsdom` for client component smoke tests.
5. **Client Env Validation**: Added `client/.env.example` with `VITE_API_URL` (optional; Vite proxy handles `/api` and `/uploads` in local dev).
