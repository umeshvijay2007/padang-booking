# Technical Architecture — PadangBooking

## System Overview
PadangBooking uses a **client-server full-stack architecture**:
- **Frontend (`padangbooking-react/`)**: React 19 Single-Page Application bundled by Vite, using `react-router-dom` for `/` (Landing) and `/app` (Booking & Dashboard).
- **Backend (`padangbooking-api/`)**: Node.js + Express REST API using `mysql2/promise`, `bcryptjs` password hashing, and stateless `jsonwebtoken` (JWT) Bearer authentication.
- **Database (MySQL 8.4)**: Relational persistence with strict `utf8mb4` / `utf8mb4_unicode_ci` encoding across all tables and connections.

---

## Frontend Architecture (`padangbooking-react/`)

### Routing & CSS Isolation
- `src/App.jsx` defines routes `/` (`LandingPage`) and `/app` (`AppPage`), redirecting unknown paths to `/`.
- `src/hooks/useStylesheet.js` dynamically mounts `/css/landing.css` on `/` and `/css/app.css` on `/app`, preventing CSS cascade collisions while preserving pixel-identical styling and dark mode.

### State Hydration, Persistence & UTF-8 Repair
- `src/services/apiClient.js` manages JWT storage (`pb-jwt`) and attaches `Authorization: Bearer <token>` and `Content-Type: application/json; charset=utf-8` to API requests.
- `src/pages/LandingPage.jsx` calls `POST /api/auth/trial-signup` and `POST /api/auth/login` (with local fallback if offline).
- `src/services/padangAppEngine.js`:
  - On load, repairs any legacy double-encoded UTF-8 mojibake strings in `localStorage` via `MOJIBAKE_MAP` / `repairObj`.
  - When a JWT is present, hydrates `ACC`, `config`, `users`, `bookings`, `waitlist`, `outbox`, `logs`, and `memberSales` from `GET /api/state`.
  - Debounces state mutations (`save`, `saveUsers`, `saveCfg`, `saveAcc`) and pushes updates to `PUT /api/state/sync` inside a MySQL transaction.

---

## Backend API (`padangbooking-api/`)

| Method & Endpoint | Auth / Role | Purpose |
|---|---|---|
| `GET /api/health` | Public | Verifies Express + MySQL pool connectivity (`SELECT 1`) |
| `POST /api/auth/trial-signup` | Public | Validates inputs, creates venue + owner (`UOWN`) + seeds fields/users/logs in a MySQL transaction, returns JWT |
| `POST /api/auth/login` | Public | Verifies email + `bcryptjs` password hash against `users`, returns JWT, venue account, and user profile |
| `POST /api/auth/register` | Public | Registers a new `customer` under a `venueId` and returns JWT |
| `GET /api/auth/me` | JWT | Returns the authenticated user profile |
| `GET /api/state` | JWT | Hydrates complete venue state (`account`, `config`, `users`, `bookings`, `waitlist`, `outbox`, `logs`, `sales`) |
| `PUT /api/state/sync` | JWT (role-checked) | Transactional sync of bookings, waitlist, outbox, logs, sales, users (`admin`/`staff`), config (`admin`), and billing (`admin`/`owner`) |
| `PUT /api/state/config` | JWT (`admin`) | Updates `venues.config_json` |
| `GET /api/bookings` | JWT | Lists bookings (optional `?day=YYYY-MM-DD` filter) |
| `POST /api/bookings` | JWT | Creates a booking using `SELECT ... FOR UPDATE` slot conflict locking |
| `PATCH /api/bookings/:id` | JWT | Updates deposit, balance, status, move, or cancellation fields |
| `GET /api/reports` | JWT (`admin`/`owner`) | 7-day SQL aggregation of booked slots, booking value, and deposits per field |

---

## MySQL Database Schema (`padangbooking-api/schema.sql`)
Database `padangbooking` uses `CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci` with InnoDB foreign keys (`ON DELETE CASCADE`):
1. **`venues`**: Venue profile, owner credentials, `trial_ends`, JSON columns (`sub_json`, `payments_json`, `alerts_json`, `venue_pay_json`, `config_json`).
2. **`users`**: Composite PK `(venue_id, id)`, unique `(venue_id, email)`, role enum (`admin`, `staff`, `owner`, `customer`), `credit`, `membership_json`.
3. **`fields`**: Composite PK `(venue_id, id)`, field `name`, `type`, `size`, `active`.
4. **`bookings`**: Composite PK `(venue_id, id)`, indexed on `(venue_id, day)`, amounts, deposit/balance tracking, status enum, `disc_json`, `promo_json`, `extras_json`, `answers_json`.
5. **`waitlist`**: Customer slot waitlist records.
6. **`outbox_emails`**: Confirmation and reminder email records.
7. **`activity_logs`**: Audit trail per venue.
8. **`member_sales`**: Membership purchase records.

---

## Security & Encoding Guarantees
- **TLS to MySQL 8.4**: `db.js` enables TLS (`ssl: { rejectUnauthorized: false }` by default) to support MySQL 8.4's `caching_sha2_password` authentication plugin.
- **UTF-8 End-to-End**: `charset: "utf8mb4"` in `mysql2`, `utf8mb4_unicode_ci` in MySQL, and `Content-Type: application/json; charset=utf-8` on all Express responses ensure special symbols (`–`, `×`, `·`, `’`) remain intact across storage and UI.
- **Production Next Steps**: Replace placeholder `JWT_SECRET` and `DB_PASSWORD`, wire `nodemailer` in `padangbooking-api` to an SMTP provider (e.g., Resend/Postmark/SES) for live email delivery, and deploy behind HTTPS (Hostinger VPS + Nginx + Certbot or Hostinger hPanel).
