# Forever Moments — Customer Website (`forevermoments.com`)

Public customer-facing React + Vite + Tailwind CSS website. Contains zero customer login/registration and zero admin functionality.

## Setup
```powershell
npm install
copy .env.example .env
npm run dev
```
Runs locally on `http://localhost:5173` and proxies `/api` to `http://localhost:5000`.

## Production Deployment (Vercel)
- **Root Directory**: `customer-website`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**:
  - `VITE_API_BASE_URL=https://api.forevermoments.com/api`
- **Headers & SPA Routing**: Defined in [vercel.json](vercel.json).
