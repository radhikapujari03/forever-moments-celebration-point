# Security & Privacy Architecture — Forever Moments Celebration Point

This document summarizes the implemented security and privacy controls across the separated **Customer Website** (`customer-website/`), **Admin Website** (`admin-website/`), and **Shared Backend API** (`backend/`).

---

## 1. Two-Website Separation & Origin Isolation

| Surface | Path / Domain | Auth Model | Allowed API Capabilities |
| :--- | :--- | :--- | :--- |
| **Website 1: Customer Website** | `customer-website/` (e.g., `forevermoments.in`) | Cookieless (`withCredentials: false`), zero authentication | Public read (`/api/public/packages`, `/gallery`, `/facilities`, `/availability`, `/settings`) + public write (`/api/public/bookings`, `/enquiries`, `/reviews`) + private token status (`GET /api/public/bookings/access/:token`) |
| **Website 2: Admin Website** | `admin-website/` (e.g., `admin.forevermoments.com`) | Mandatory Admin login (`HttpOnly` cookie + CSRF header / Bearer fallback) | Full CRUD, customer CRM, analytics, media uploads, settings, and token revocation under `/api/admin/*` |

- **Origin-scoped CORS (`backend/config/corsOptions.js`)**:
  - Admin endpoints (`/api/admin/*`, `/api/auth/*`) only accept `Origin` values from `ADMIN_ORIGINS` (`http://localhost:5174`, `https://admin.forevermoments.com` in deployment) and disallow `CUSTOMER_ORIGINS`.
  - Public endpoints allow `CUSTOMER_ORIGINS` without credentials (`credentials: false`).
- **Search Engine Isolation (`admin-website/vercel.json`)**: Admin deployment returns `X-Robots-Tag: noindex, nofollow`, `X-Frame-Options: DENY`, and `Referrer-Policy: same-origin`.

---

## 2. Booking Privacy & Private Status Access Tokens

- **No Public Customer or Booking Lists**: There are no `GET /api/public/customers`, `GET /api/public/bookings`, `GET /api/bookings/my`, or account registration routes (`/register` returns `404`).
- **Cryptographic Receipt Token (`backend/controllers/bookingController.js`, `backend/models/Booking.js`)**:
  - On booking creation (`POST /api/public/bookings`), the backend generates a 24-byte (192-bit, 48-hex-char) random token via `crypto.randomBytes(24).toString('hex')`.
  - Only the SHA-256 hash (`accessTokenHash`, `select: false`) is stored in MongoDB alongside `accessTokenExpiresAt` (`BOOKING_TOKEN_TTL_DAYS`, default `30` days) and `accessTokenRevokedAt`.
  - Neither MongoDB `_id`, `bookingId`, phone number, nor email can authorize a status check (`GET /api/public/bookings/access/:token`).
- **Token Revocation & Expiry**:
  - Expired tokens and admin-revoked tokens (`PATCH /api/admin/bookings/:id/revoke-token`) immediately fail with `404`.
- **Zero Public PII Echo**:
  - Public booking receipts and token status responses omit MongoDB `_id`, full `phoneNumber`, `email`, `adminNotes`, and `accessTokenHash`, returning only `maskedPhone` (e.g., `******3210`).
  - `POST /api/public/enquiries` omits `phone`, `email`, and `adminNotes` from its response.

---

## 3. Admin Authentication, CSRF, Lockout & Audit Trail

- **Admin-Only Accounts & Hashing (`backend/models/User.js`, `backend/models/Admin.js`)**:
  - Passwords hashed with `bcryptjs` (salt rounds: `12`).
  - Public registration (`POST /api/*/register`) is disabled; accounts can only be provisioned via backend CLI (`npm run seed`) or an authenticated admin.
  - Inactive accounts (`isActive: false`) and non-admin roles (`role !== 'admin'`) are rejected on login (`403`) and middleware (`protect` + `authorize('admin')`).
- **Session Cookies & Revocation (`backend/utils/cookies.js`, `backend/controllers/authController.js`)**:
  - Issued in `HttpOnly` cookies (`SameSite` configurable via `AUTH_COOKIE_SAME_SITE`; `Secure` forced in production or when `SameSite=None`).
  - Password changes and explicit logout (`POST /api/admin/auth/logout`) increment `tokenVersion`, immediately revoking previously issued cookies and Bearer JWTs.
- **CSRF Defense-in-Depth (`backend/middleware/authMiddleware.js`)**:
  - State-changing requests using cookie authentication validate `Origin`/`Referer` strictly against `ADMIN_ORIGINS` (blocking `CUSTOMER_ORIGINS`) and enforce the custom `X-Admin-Client: forever-moments-admin` header when browser `Origin` is present.
- **Rate Limiting & Account Lockout (`backend/middleware/securityMiddleware.js`, `backend/controllers/authController.js`)**:
  - IP-based rate limiters (`authLimiter`, `publicWriteLimiter`, `apiLimiter`).
  - Per-account lockout (`MAX_FAILED_LOGIN_ATTEMPTS=5`, `LOGIN_LOCKOUT_MINUTES=15`): repeated failed admin password attempts lock the account temporarily with HTTP `423 Locked`.
- **Admin Action Audit Log (`backend/models/AdminAuditLog.js`, `backend/services/adminAuditService.js`)**:
  - Records `ADMIN_LOGIN_SUCCESS`, `ADMIN_LOGIN_FAILED`, `ADMIN_ACCOUNT_LOCKED`, `ADMIN_LOGOUT`, `ADMIN_PASSWORD_CHANGED`, `BOOKING_STATUS_UPDATED`, `BOOKING_PAYMENT_UPDATED`, `BOOKING_DELETED`, `BOOKING_TOKEN_REVOKED`, `PACKAGE_*`, `GALLERY_*`, and `SETTINGS_*` (viewable at `GET /api/admin/audit-logs`), without storing passwords, tokens, or raw PII payloads.

---

## 4. Database, Pricing, Validation & File Privacy

- **Injection & Header Security (`backend/app.js`, `backend/middleware/securityMiddleware.js`)**: `helmet` headers, `x-powered-by` disabled, recursive `$`/`.` Mongo operator stripping (`sanitizeMongoInput`), and strict schema validation (`req.validated`).
- **Server-Side Pricing & Concurrency (`backend/services/bookingService.js`)**: Package/add-on totals and slot durations are always resolved from MongoDB; `BookingLock` serializes concurrent reservations per venue day, and duplicate/terminal booking confirmations are rejected with `409`.
- **Safe Errors (`backend/middleware/errorMiddleware.js`)**: Sanitizes `CastError` paths without reflecting raw input values, and suppresses unhandled `500` error internals in production.
- **Media Upload Hygiene (`backend/services/mediaService.js`)**: Validates MIME type, binary magic bytes (PNG/JPEG/WebP), and 5 MB max file size on server-side uploads; Cloudinary secrets never enter either frontend bundle.
