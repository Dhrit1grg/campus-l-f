# Findly Campus — API Reference

Base URL: `/api`  
All errors use the envelope:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message"
  }
}
```

## Authentication & Users
| Method & Path | Auth | Description |
| --- | --- | --- |
| `POST /auth/register` | Public | Register user, set cookies, send verification email |
| `POST /auth/login` | Public | Sign in (lockout after 5 failures), issue 15m access + 7d refresh cookies |
| `POST /auth/refresh` | Cookie | Rotate refresh token (reuse detection revokes all tokens) |
| `POST /auth/verify-email` | Public | Verify email with signed 24h token |
| `POST /auth/resend-verification` | User | Resend verification email |
| `POST /auth/forgot-password` | Public | Send 1h single-use reset token |
| `POST /auth/reset-password` | Public | Reset password with token |
| `GET /auth/me` | User | Get current user profile |
| `POST /auth/logout` | Public | Revoke refresh token and clear cookies |
| `PATCH /users/me` | User | Update name, department, phone, notification preferences |
| `POST /users/me/password` | User | Change password |
| `DELETE /users/me` | User | Anonymize and deactivate account |

## Metadata & Items
| Method & Path | Auth | Description |
| --- | --- | --- |
| `GET /meta` | Public | Active zones, categories, colors, proof-question templates |
| `GET /items` | User | Paginated, filtered, searchable item listings |
| `POST /items` | Verified | Create lost/found item with up to 4 Sharp-processed photos |
| `GET /items/mine` | User | Current user's reports |
| `GET /items/:id` | User | Item detail (`privateDetails` only for owner/security/admin) |
| `PATCH /items/:id` | Owner | Update open item |
| `DELETE /items/:id` | Owner | Soft-delete item (`status: removed`) |
| `GET /items/:id/similar` | User | Similar open items |
| `POST /items/:id/flag` | User | Flag abuse (auto-hides at 5 flags) |
| `POST /items/matches/preview` | User | Live draft match scoring |

## Matches & Claims
| Method & Path | Auth | Description |
| --- | --- | --- |
| `GET /matches` | User | Persisted matches for user's open items |
| `POST /matches/:id/dismiss` | Participant | Dismiss match permanently |
| `POST /matches/:id/seen` | Participant | Mark match seen |
| `POST /items/:id/claims` | Verified | Submit claim with proof answers & optional proof photos |
| `GET /claims?role=claimant\|owner` | User | List claims |
| `GET /claims/:id` | Participant/Staff | Claim detail (handover code only for claimant) |
| `POST /claims/:id/approve` | Finder/Staff | Approve claim, generate 6-digit code, reject competing claims |
| `POST /claims/:id/reject` | Finder/Staff | Reject claim |
| `POST /claims/:id/cancel` | Claimant | Cancel pending claim |
| `POST /claims/:id/handover` | Finder/Staff | Confirm 6-digit handover code |
| `GET /claims/:id/messages` | Participant/Staff | List claim chat messages |
| `POST /claims/:id/messages` | Participant/Staff | Send claim chat message |

## Notifications, Security & Admin
| Method & Path | Auth | Description |
| --- | --- | --- |
| `GET /notifications` | User | Paginated notifications |
| `GET /notifications/unread-count` | User | Unread count |
| `POST /notifications/:id/read` | User | Mark read |
| `POST /notifications/read-all` | User | Mark all read |
| `GET /security/queue` | Security/Admin | Custody & handover queue |
| `POST /security/items/:id/receive` | Security/Admin | Log item into desk custody |
| `POST /security/claims/:id/handover` | Security/Admin | Complete handover at desk |
| `GET /security/log.csv` | Security/Admin | Export custody/handover CSV |
| `GET /admin/stats` | Admin | Aggregated analytics |
| `GET/PATCH /admin/users` | Admin | Manage user roles, status, verification |
| `GET /admin/flags`, `POST /admin/items/:id/hide` | Admin | Moderate flagged items |
| `GET/POST/PATCH /admin/zones`, `/admin/categories` | Admin | Manage campus zones and categories |
| `GET /admin/audit` | Admin | Audit log viewer |
