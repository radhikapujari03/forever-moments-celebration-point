# Forever Moments — Frontend

React + Vite single-page app for the Forever Moments Celebration Point booking
experience, including the public marketing site and the customer account area.

## Stack

- React 19 + Vite
- Tailwind CSS v4 (luxury black / champagne-gold / blush theme)
- React Router
- Axios
- Framer Motion
- Lucide icons

## Quick start

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
npm run lint
npm run build
```

The API defaults to `http://localhost:5000/api/v1`. Override it with:

```bash
# frontend/.env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

During development you can also use the Vite proxy (`/api` → backend).

> Use the same host for the frontend and API (`localhost` with `localhost`, or
> `127.0.0.1` with `127.0.0.1`). Mixing them counts as cross-site and the
> `SameSite=Lax` session cookie will not be sent.

## Routes

| Path | Access | Description |
| --- | --- | --- |
| `/` | Public | Home |
| `/about`, `/packages`, `/gallery`, `/facilities`, `/contact` | Public | Marketing pages |
| `/book` | Public | Multi-step real booking flow with live calendar, occasions, slots, add-ons and contact details |
| `/booking/confirmed` | Public | Booking reference and confirmation summary |
| `/login` | Public | Customer sign in (`?redirect=/account/...` supported) |
| `/register` | Public | Customer registration |
| `/account` | Customer | Dashboard: welcome, booking counts, next celebration, recent activity |
| `/account/bookings` | Customer | Booking history with status/payment filters and pagination |
| `/account/bookings/:bookingId` | Customer | Booking details, status tracker, cancellation request |
| `/account/profile` | Customer | Profile editing, password change, account metadata |

Old paths (`/dashboard`, `/my-bookings`, `/profile`) redirect into `/account`.

## Authentication

- Login/registration uses an **HttpOnly session cookie** set by the backend, so no
  token is stored in `localStorage` or `sessionStorage`.
- A copy of the access token is kept in memory only (`services/api.js`) as a
  fallback when cross-site cookies are blocked.
- `AuthProvider` restores the session on reload with `GET /auth/me`.
- `ProtectedRoute` redirects unauthenticated visitors to
  `/login?redirect=<current path>` and supports optional role guards.
- Signing out clears the backend session and local auth state.
- Changing the password re-issues a session so the current device stays signed in
  while older tokens are revoked.

## Project structure

```
src/
  components/     Shared UI (Navbar, Button, StatusBadge, CancellationDialog, ...)
  components/booking/  Live booking calendar
  context/        AppContext, AuthProvider, auth context
  hooks/          useAuth, useAppContext, usePageMeta, useScrolled
  layouts/        MainLayout, AuthLayout, AccountLayout
  pages/          Public pages + real booking flow, Login, Register, Dashboard, bookings, Profile
  services/       api client, authService, bookingAccountService, bookingService
  utils/          currency/date/time formatting, package display mapping
```

## Real booking flow

1. Packages are loaded from `GET /packages` so prices and variants are always the
   database values (the static catalogue is a fallback only).
2. “Book Now” opens `/book?package=<id>&variant=<id>`.
3. The wizard collects the package/variant, occasion and guests, then shows a
   month calendar built from `GET /availability/month`.
4. Selecting a date loads real slots from `GET /availability?date=...&packageId=...`.
5. Contact details and add-ons are submitted to `POST /bookings`. The backend
   recalculates duration, package price, add-on prices and the total.
6. The confirmation page shows the booking reference and status. Signed-in
   customers can open it directly in the dashboard; guests are invited to create
   an account (guest bookings are never claimed by email/phone).
7. If the slot is taken between selection and submission, the API returns `409`
   and the wizard returns to the date step with fresh availability.

## Booking account features

- Dashboard booking statistics (`/bookings/my/stats`).
- Booking history with `bookingStatus` / `paymentStatus` filters.
- Full booking details including add-ons, message, admin notes and payment state.
- Two-step cancellation: the customer submits a reason, an admin resolves the
  request. A pending request is shown on the booking and can be dismissed by an
  admin status update.
