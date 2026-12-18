# Forever Moments — Shared Backend API (`api.forevermoments.com`)

Node.js + Express + MongoDB Atlas + Mongoose REST API powering both `customer-website/` (`/api/public/*`) and `admin-website/` (`/api/admin/*`).

## Setup & Scripts
```powershell
npm install
copy .env.example .env
npm run seed    # Seed initial admin user, packages, gallery & settings
npm run dev     # Start dev server on :5000
npm run start   # Start production server
npm run backup  # Export JSON snapshot to backups/
npm test        # Run automated integration & security test suite
```

## Key Production Env Vars (Render)
See [../render.yaml](../render.yaml) and [.env.example](.env.example):
- `NODE_ENV=production`, `TRUST_PROXY=1`
- `MONGODB_URI`, `JWT_SECRET` (32+ chars)
- `CUSTOMER_ORIGINS`, `ADMIN_ORIGINS`, `CORS_ORIGINS`
- `AUTH_COOKIE_SECURE=true`, `AUTH_COOKIE_SAME_SITE=none`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Optional SMTP: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
