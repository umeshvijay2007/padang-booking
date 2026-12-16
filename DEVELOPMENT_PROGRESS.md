# PadangBooking — Development Progress Report

**Last Updated:** 2026-12-16  
**Workspace:** `Application studios/`

---

## 1. Overall Project Status
- **Phase:** Local Full-Stack Development & Integration Testing (Phases 1–3 Complete; Phase 4 Hostinger Production Deployment Pending).
- **Architecture:** Migrated from a static HTML/CSS/JS `localStorage` prototype (`padangbooking-code/`) to a full-stack **React + Vite** frontend (`padangbooking-react/`) backed by a **Node.js + Express + MySQL 8.4** REST API (`padangbooking-api/`).
- **Encoding:** Application-wide UTF-8 (`utf8mb4_unicode_ci`) encoding and `localStorage` mojibake repair implemented so special characters (`–`, `—`, `·`, `×`, `’`) render consistently.

---

## 2. Completed Frontend Functionality (`padangbooking-react/`)
- **Routing & Styling:**
  - `react-router-dom` routes `/` (`LandingPage.jsx`) and `/app` (`AppPage.jsx`).
  - Route-isolated stylesheet loading (`useStylesheet.js`) preserving 100% of `landing.css` and `app.css` (including light/dark theme support).
- **Landing Page (`/`):**
  - Marketing sections (Hero, Pain Points, Features, DuitNow QR & Bank Transfer Payments, How It Works, Pricing, FAQ).
  - Tabbed **30-Day Free Trial Sign Up** (`POST /api/auth/trial-signup`) and **Owner Login** (`POST /api/auth/login`) with JWT storage (`pb-jwt`) and local fallback.
- **Booking & Venue Management App (`/app`):**
  - All 11 role-based views preserved: **Book a field**, **Log in / Register**, **My bookings**, **Membership**, **Front desk**, **Customers**, **Emails**, **Reports**, **Activity log**, **Setup**, and **Plan & payments**.
  - `apiClient.js` + `padangAppEngine.js` hydrate venue state from `GET /api/state` and debounce-sync mutations to `PUT /api/state/sync`.

---

## 3. Completed Backend Functionality (`padangbooking-api/`)
- **Server & Security (`src/server.js`, `src/middleware/auth.js`):**
  - Express server with `helmet`, `cors`, `express.json`, and `Content-Type: application/json; charset=utf-8`.
  - JWT Bearer authentication (`signToken`, `requireAuth`, `requireRole`) and `bcryptjs` password hashing.
- **Routes:**
  - `GET /api/health` — Database & API health check.
  - `POST /api/auth/trial-signup`, `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`.
  - `GET /api/state`, `PUT /api/state/sync`, `PUT /api/state/config`.
  - `GET /api/bookings`, `POST /api/bookings`, `PATCH /api/bookings/:id`.
  - `GET /api/reports` — 7-day SQL field utilisation & revenue aggregation.
- **Backend Utilities (`src/utils/`):**
  - `seed.js` — Seeds default fields, rate cards, membership tiers, demo accounts, and initial logs for new trial venues.
  - `pricing.js`, `bookingExpiry.js`, `paymentMigration.js` — Server-side pricing, booking expiry, and payment migration helpers.

---

## 4. MySQL Database Configuration & Connection Status
- **Engine:** MySQL Community Server `8.4.9` (`InnoDB`), installed locally in user-space (`C:\Users\umesh\mysql84\...`, data dir `C:\Users\umesh\mysql-data\`).
- **Host & Port:** `127.0.0.1:3306`
- **Database Name:** `padangbooking`
- **Character Set & Collation:** `utf8mb4` / `utf8mb4_unicode_ci`
- **Connection Pool (`src/config/db.js`):** `mysql2/promise` with `charset: "utf8mb4"` and TLS enabled (`ssl: { rejectUnauthorized: false }`) for MySQL 8.4 `caching_sha2_password`.
- **Schema (`schema.sql`):** 8 tables created and verified (`venues`, `users`, `fields`, `bookings`, `waitlist`, `outbox_emails`, `activity_logs`, `member_sales`).
- **Credentials:** Configured via `padangbooking-api/.env` (excluded from Git; no passwords/secrets stored in documentation).

---

## 5. Completed API Testing
- Verified `GET /api/health` returns `{"ok":true,"db":"connected"}`.
- Verified `POST /api/auth/trial-signup` creates a venue, seeds fields/users in MySQL, and returns a valid JWT + venue account.
- Verified `POST /api/auth/login` authenticates existing venue accounts and returns a JWT.
- Verified `GET /api/state` returns clean UTF-8 data (`Padang A (FIFA) (105m × 68m)`, `Padang 9 – 1 (64m × 49m)`, `Office league – Finance`).
- Verified `GET /api/reports` returns 7-day field summary rows.
- Verified `padangbooking-react` production build (`npm run build`) compiles with 0 errors.

---

## 6. Pending Features & Tasks
- **Live Email Delivery:** Wire `nodemailer` in `padangbooking-api` to a real SMTP provider (e.g., Hostinger Email, Resend, or Postmark) so confirmation and 24-hour reminder emails send instead of queuing only in `outbox_emails`.
- **Production Hardening:** Replace local development `JWT_SECRET` and `DB_PASSWORD`, and remove/disable demo accounts and demo trial-reminder controls before going live.
- **Hostinger Deployment (Phase 4):** Deploy `padangbooking-api` (PM2/Node.js), `padangbooking-react/dist` (Nginx/hPanel), and `schema.sql` to Hostinger with HTTPS/SSL.

---

## 7. Existing Bugs & Unresolved Issues
- **Windows `mysqlsh.exe` Auth Plugin Warning:** Running `mysqlsh.exe` without `--mysql` can trigger `Error 2059 (auth_gssapi_client)`; use `mysql.exe` or `mysqlsh.exe --mysql --sql`.
- **Backup Files in `padangbooking-api/src/routes/`:** Multiple `.bak` backup files exist in `src/routes/` from iterative route updates and should be cleaned up before production deployment.
- **Static Prototype (`padangbooking-code/`):** Kept as reference; `padangbooking-code/js/api.js` is present alongside the React app.

---

## 8. Frontend & Backend Startup Commands
Run the entire local stack (MySQL 8.4 + Express API + Vite React) with one command from `Application studios/`:
```powershell
.\start-local.ps1
```
Or start services individually:
- **Backend (`padangbooking-api/`):** `npm.cmd run dev` (runs on `http://localhost:5000`)
- **Frontend (`padangbooking-react/`):** `npm.cmd run dev` (runs on `http://localhost:5173`)

---

## 9. GitHub Repository Status
- **Remote (`origin`):** `https://github.com/umeshvijay2007/padang-booking.git`
- **Branch:** `main` (up to date with `origin/main`, clean working tree prior to adding `DEVELOPMENT_PROGRESS.md`).

---

## 10. Exact Next Step to Continue Development
1. Complete end-to-end browser verification of booking creation, front-desk deposit/balance collection, and setup changes on `http://localhost:5173` while inspecting `bookings` and `activity_logs` in MySQL.
2. Clean up `.bak` files in `padangbooking-api/src/routes/`, commit `DEVELOPMENT_PROGRESS.md` to `main`, and proceed to **Phase 4: Hostinger Production Deployment**.
