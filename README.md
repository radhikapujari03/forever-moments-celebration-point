# Forever Moments Celebration Point — Full-Stack Monorepo

A production-ready MERN platform with **two completely separate frontend websites** sharing one secured Express + MongoDB Atlas backend.

```text
forever-moments/
├── customer-website/   # Website 1: Public showcase & booking portal (forevermoments.com -> Vercel)
├── admin-website/      # Website 2: Protected Admin Console (admin.forevermoments.com -> Vercel)
├── backend/            # Shared REST API (api.forevermoments.com -> Render)
├── render.yaml         # Render deployment blueprint for backend/
└── SECURITY.md         # Security & privacy controls documentation
```

---

## Architecture Principles

- **Customer Website (`customer-website/`)**: Publicly accessible with zero login, zero registration, zero customer passwords/dashboards, and zero admin links. Booking requests return a `Pending` reference (`FM-...`) plus a one-time cryptographic private status URL (`/booking/status/:token`).
- **Admin Website (`admin-website/`)**: Isolated domain and build protected behind mandatory administrator authentication (`HttpOnly`, `Secure`, `SameSite=None` cookies + strict `ADMIN_ORIGINS` CORS + `X-Admin-Client` CSRF header).
- **Shared Backend (`backend/`)**: Enforces server-side package pricing, `BookingLock` concurrency safety, role-gated `/api/admin/*` endpoints, privacy-safe `/api/public/*` endpoints, account lockout, Cloudinary server-side media uploads, and persistent admin audit logs.

---

## Local Development Setup

### Prerequisites
- Node.js 20+ (tested on Node v24)
- MongoDB Atlas connection string (or local MongoDB `127.0.0.1:27017`)
- Cloudinary account (required for persistent media uploads in production)

### 1. Backend (`http://localhost:5000`)
```powershell
cd backend
npm install
copy .env.example .env
# Edit backend/.env with MONGODB_URI, JWT_SECRET, SEED_ADMIN_* and CLOUDINARY_*
npm run seed
npm run dev
```

### 2. Customer Website (`http://localhost:5173`)
```powershell
cd customer-website
npm install
copy .env.example .env
npm run dev
```

### 3. Admin Website (`http://localhost:5174`)
```powershell
cd admin-website
npm install
copy .env.example .env
npm run dev
```

---

## Production Deployment Guide

### Step 1: MongoDB Atlas & Backups
1. Create or open your cluster in MongoDB Atlas (database: `forever_moments`).
2. Add a dedicated database user with read/write access scoped to `forever_moments`.
3. Under **Network Access**, restrict access appropriately (on Render starter tiers without static outbound IPs, configure Render outbound IPs or secure VPC peering; never embed credentials in git).
4. Enable **Automated Cloud Backups / Continuous Snapshots** in MongoDB Atlas under **Backup**.
5. For manual or cron JSON snapshots from a trusted admin environment, run:
   ```powershell
   cd backend
   npm run backup
   ```
   *(Exports collections to `backend/backups/<timestamp>/`, excluded from git.)*

### Step 2: Cloudinary Setup
1. Sign in to Cloudinary and copy **Cloud Name**, **API Key**, and **API Secret**.
2. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` strictly in **Render backend environment variables**—never in either frontend's env vars.

### Step 3: Deploy Shared Backend on Render (`api.forevermoments.com`)
1. Connect this repository in Render via [render.yaml](render.yaml) (or create a Web Service with Root Directory `backend`, Build Command `npm install`, Start Command `npm start`, Health Check Path `/api/health`).
2. Configure environment variables:
   - `NODE_ENV=production`
   - `TRUST_PROXY=1`
   - `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/forever_moments?retryWrites=true&w=majority`
   - `JWT_SECRET=<strong-random-64-char-secret>`
   - `CUSTOMER_ORIGINS=https://forevermoments.com,https://www.forevermoments.com`
   - `ADMIN_ORIGINS=https://admin.forevermoments.com`
   - `CORS_ORIGINS=https://forevermoments.com,https://www.forevermoments.com,https://admin.forevermoments.com`
   - `AUTH_COOKIE_SECURE=true`
   - `AUTH_COOKIE_SAME_SITE=none`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - Optional SMTP notifications: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
3. One-time database seed from Render Shell (or securely from local with production `MONGODB_URI`), then **remove** `SEED_ADMIN_PASSWORD` from runtime env vars:
   ```bash
   npm run seed
   ```
4. Add Custom Domain `api.forevermoments.com` in Render and verify automatic TLS/HTTPS provisioning.

### Step 4: Deploy Website 1 — Customer Website on Vercel (`forevermoments.com`)
1. Create Vercel **Project 1** linked to this repository with:
   - **Root Directory**: `customer-website`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
2. Set Environment Variables (from [customer-website/.env.production.example](customer-website/.env.production.example)):
   - `VITE_API_BASE_URL=https://api.forevermoments.com/api`
3. Add Custom Domains `forevermoments.com` and `www.forevermoments.com` in Vercel.

### Step 5: Deploy Website 2 — Admin Website on Vercel (`admin.forevermoments.com`)
1. Create Vercel **Project 2** (separate Vercel project!) linked to this repository with:
   - **Root Directory**: `admin-website`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
2. Set Environment Variables (from [admin-website/.env.production.example](admin-website/.env.production.example)):
   - `VITE_API_BASE_URL=https://api.forevermoments.com/api`
   - `VITE_ADMIN_SITE_URL=https://admin.forevermoments.com`
   - `VITE_CUSTOMER_SITE_URL=https://forevermoments.com`
3. Add Custom Domain `admin.forevermoments.com` in Vercel. ([admin-website/vercel.json](admin-website/vercel.json) automatically applies `X-Robots-Tag: noindex, nofollow` and `X-Frame-Options: DENY`.)

### Step 6: Domain DNS Configuration
Configure these DNS records at your domain registrar (exact CNAME/A targets shown in Vercel & Render dashboards):

| Host / Subdomain | Type | Target / Value | Service |
| :--- | :--- | :--- | :--- |
| `@` (`forevermoments.com`) | `A` / `ALIAS` | Vercel apex IP (`76.76.21.21` or Vercel-assigned) | Customer Website (Vercel) |
| `www` | `CNAME` | `cname.vercel-dns.com` (or project CNAME) | Customer Website (Vercel) |
| `admin` | `CNAME` | `cname.vercel-dns.com` (or Admin project CNAME) | Admin Website (Vercel) |
| `api` | `CNAME` | `<service>.onrender.com` | Shared Backend (Render) |

Confirm HTTPS certificates issue cleanly for all 3 domains before opening traffic.

---

## Automated Verification Commands

```powershell
# Backend security & workflow tests (16 tests)
cd backend; npm test

# Customer website lint & production build
cd customer-website; npm run lint; npm run build

# Admin website lint & production build
cd admin-website; npm run lint; npm run build
```

---

## Post-Deployment Production Checklist

### Customer Website (`https://forevermoments.com`)
- [ ] Zero login/register pages and zero `/admin` routes exist.
- [ ] Packages, Facilities, and Gallery load dynamically from `https://api.forevermoments.com/api/public/*`.
- [ ] Availability calendar blocks holidays/closed days and prevents overlapping slots.
- [ ] Submitting a booking displays `FM-...` reference ID, private status URL, and dynamic WhatsApp button.
- [ ] Private booking receipt link refreshes status accurately without exposing `email`, raw phone, or `adminNotes`.

### Admin Website (`https://admin.forevermoments.com`)
- [ ] Unauthenticated visit to `/` redirects to `/login`.
- [ ] Logging in as admin loads live Overview counts, Bookings, Calendar, Customers, Packages, Gallery, Enquiries, Payments, Analytics charts, and Settings.
- [ ] Approving/rejecting a booking updates availability and reflects immediately on the customer's private link.
- [ ] Uploading/deleting gallery and package images persists on Cloudinary.
- [ ] Logout clears session cookies and rejects stale tokens (`401`).

### Security Probes
- [ ] `GET https://api.forevermoments.com/api/admin/dashboard` without session -> `401`.
- [ ] `Origin: https://forevermoments.com` calling `/api/admin/*` -> rejected by CORS (`403`).
- [ ] Tampering with client `totalAmount` on `POST /api/public/bookings` -> ignored; MongoDB price used.
- [ ] Duplicate slot booking on a confirmed slot -> rejected (`409`).
