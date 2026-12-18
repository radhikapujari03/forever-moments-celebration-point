# Forever Moments — Admin Website (`admin.forevermoments.com`)

Isolated administrative console (React + Vite + Tailwind CSS + Recharts) for managing bookings, calendar, customers, packages, gallery media, enquiries, payments, analytics, and settings.

## Setup
```powershell
npm install
copy .env.example .env
npm run dev
```
Runs locally on `http://localhost:5174` and proxies `/api` to `http://localhost:5000`. Sign in using an admin account provisioned on the backend (`npm run seed`). Public registration is disabled.

## Production Deployment (Vercel)
- **Root Directory**: `admin-website`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_BASE_URL=https://api.forevermoments.com/api`
  - `VITE_ADMIN_SITE_URL=https://admin.forevermoments.com`
  - `VITE_CUSTOMER_SITE_URL=https://forevermoments.com`
- **Headers & Indexing Protection**: [vercel.json](vercel.json) enforces `X-Robots-Tag: noindex, nofollow`, `X-Frame-Options: DENY`, and `Referrer-Policy: same-origin`.
