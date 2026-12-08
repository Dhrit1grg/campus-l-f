# Changelog

## 2.0.0 — Full Rebuild & Upgrade (Phases 1–10)
- **Foundation**: ESLint, Prettier, Zod env validation, Pino structured logging, Helmet, CORS, rate limiting, Mongo sanitize, and Vitest + Supertest + Testing Library suites.
- **Design System & App Shell**: Light/dark CSS tokens, 16 reusable UI primitives (`/dev/ui`), responsive Sidebar/TopBar/BottomNav, React Router, and TanStack Query.
- **Authentication**: Short-lived JWT access tokens + rotating refresh tokens with reuse detection, email verification, password reset, login lockout, profile settings, and account deletion.
- **Items & Photos**: Sharp WebP resizing + EXIF stripping (up to 4 photos), private identifying details (`privateDetails`), 4-step report wizard with autosaved draft, browse filters & pagination, abuse flagging, and expiry job.
- **Smart Matching v2**: Synonym-aware cosine text similarity, dynamic campus-zone graph distance, persisted `Match` records, match explanations, and dismissal.
- **Claims & Handover**: Proof-of-ownership claims, multi-claim review, 6-digit handover codes, in-claim chat, and audit logging.
- **Notifications**: Real-time Socket.IO alerts, inbox page, unread badge, and user notification preferences.
- **Security Desk & Admin**: Custody queue + CSV export, aggregated analytics, moderation queue, user/zone/category management, and audit logs.
- **PWA & Polish**: Web app manifest, service worker, offline fallback, keyboard shortcuts (`/` and `n`), and i18n helper.
