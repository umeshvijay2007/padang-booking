# PadangBooking

**PadangBooking** is a full-stack online field booking, deposit collection, and venue management platform built for football and futsal field owners in Malaysia. It replaces manual WhatsApp/spreadsheet booking workflows with a 24/7 customer booking portal, direct-to-bank **DuitNow QR** and **Bank transfer** deposit tracking, automated membership discounts, front-desk operations, owner reports, and MySQL persistence.

## Documentation

- **[PRODUCT.md](PRODUCT.md)** — Product specification, target users, roles, pricing, and core workflows.
- **[TECH.md](TECH.md)** — Full-stack technical architecture, REST API endpoints, MySQL `utf8mb4` schema, auth, and state sync.
- **[STACK.md](STACK.md)** — Complete technology stack (React, Vite, Express, MySQL 8.4), dependencies, design tokens, and hosting.

---

## Project & Website Structure

The workspace contains the active full-stack React + Express + MySQL implementation alongside the original static prototype:

```text
Application studios/
├── padangbooking-react/          # React + Vite frontend SPA
│   ├── index.html                # Loads Google Fonts (Barlow Condensed, Figtree)
│   ├── .env.local                # VITE_API_URL=http://localhost:5000/api
│   ├── public/css/
│   │   ├── landing.css           # Styles for the public landing page (/)
│   │   └── app.css               # Styles for the booking & dashboard app (/app), light & dark mode
│   └── src/
│       ├── main.jsx              # React root mount
│       ├── App.jsx               # React Router (/ -> LandingPage, /app -> AppPage)
│       ├── hooks/
│       │   └── useStylesheet.js  # Route-isolated stylesheet loader
│       ├── pages/
│       │   ├── LandingPage.jsx   # Marketing page, pricing, FAQ, trial sign-up & owner login
│       │   └── AppPage.jsx       # 11 role-based views, dialogs, trial lock, and toasts
│       ├── services/
│       │   ├── apiClient.js      # Fetch wrapper with JWT Bearer auth
│       │   └── padangAppEngine.js# Core app logic, MySQL state hydration/sync, and UI rendering
│       └── utils/
│           └── storage.js        # Shared localStorage keys, hash helper, regexes, and constants
│
├── padangbooking-api/            # Node.js + Express + MySQL backend API
│   ├── schema.sql                # MySQL 8.4 utf8mb4_unicode_ci database schema (8 tables)
│   ├── .env / .env.example       # DB credentials, JWT secret, CORS origin, port
│   └── src/
│       ├── server.js             # Express entry point, security middleware, UTF-8 JSON headers
│       ├── config/db.js          # mysql2/promise connection pool
│       ├── middleware/auth.js    # JWT verification & role-based access control
│       ├── utils/seed.js         # Default venue setup, fields, tiers, demo users & sample logs
│       └── routes/
│           ├── auth.js           # Trial sign-up, login, customer registration, profile
│           ├── state.js          # Full venue state hydration & transactional sync
│           ├── bookings.js       # Booking creation (with slot-lock guard) & updates
│           └── reports.js        # 7-day SQL field utilisation & revenue aggregation
│
├── padangbooking-code/           # Original static HTML/CSS/JS prototype (reference)
├── start-local.ps1               # One-command launcher for MySQL 8.4 + API + React dev server
├── README.md                     # Project overview & website structure
├── PRODUCT.md                    # Product specification
├── TECH.md                       # Technical architecture & database schema
└── STACK.md                      # Tech stack & deployment guide
```

---

## Website Pages & Views Breakdown

### 1. Public Landing Page (`/` — `LandingPage.jsx`)
- **Header**: Brand logo, section links (`#features`, `#payments`, `#pricing`, `#faq`), and dynamic CTA (`Log in` / `Start free trial` or `Go to <Venue>`).
- **Hero**: Value proposition for Malaysian venue owners with an interactive-style booking & DuitNow QR preview card.
- **Pain Points & Features (`#features`)**: Highlights solving WhatsApp/spreadsheet double bookings and no-shows across 6 feature cards.
- **Payments (`#payments`)**: Explains zero-gateway-fee **DuitNow QR** and **Bank transfer** payments directly to the venue's bank account.
- **How It Works (`#how`)**: 3-step onboarding (Sign up → Set up fields → Share booking link).
- **Pricing (`#pricing`) & FAQ (`#faq`)**: Monthly (`RM199/month`), Yearly (`RM1,990/year`), `RM500` setup add-on, and owner FAQ accordion.
- **Sign Up / Log In (`#signup`)**: Tabbed form that provisions a new venue + 30-day trial in MySQL (`POST /api/auth/trial-signup`) and redirects to `/app?welcome=1`.

### 2. Booking & Venue Management App (`/app` — `AppPage.jsx`)
Role-based Single-Page Application with 11 views controlled by the sticky navigation bar:

| View ID | Label | Roles | Purpose |
|---|---|---|---|
| `#view-book` | Book a field / Customer view | Guest, Customer, Admin | Date & field selector, live slot availability, `+ Referee` tags, promo/credit/member discounts, and deposit checkout |
| `#view-auth` | Log in / Register | Guest | Customer/staff login (with demo quick-fill buttons) and self-registration |
| `#view-mine` | My bookings | Customer | Upcoming/past bookings, cancellation/credit status, KPIs, and personal/bank details |
| `#view-membership` | Membership | Guest, Customer | View active membership quota/expiry and browse/subscribe to tiers |
| `#view-desk` | Front desk | Admin, Staff | Daily schedule, add walk-in/phone/series bookings, record deposits, collect balances, mark no-shows, move/cancel |
| `#view-customers` | Customers | Admin, Staff | Searchable directory, credit/membership tracking, and front-desk customer registration |
| `#view-emails` | Emails | Admin | Automated booking confirmation & 24-hour reminder email queue |
| `#view-owner` | Reports | Admin, Owner | 7-day KPIs, field utilisation bars, and booking value by field (`RM`) |
| `#view-activity` | Activity log | Admin, Owner | Filterable audit log of bookings, payments, refunds, credits, memberships, and setup changes |
| `#view-setup` | Setup | Admin | Configure fields (`Padang A (FIFA)`, `Padang 9 – 1`, `Padang 9 – 2`), slot times, rate cards, deposits, extras, promos, and blocks |
| `#view-billing` | Plan & payments | Admin | Trial/subscription status, venue bank/DuitNow QR settings, subscription history, and demo reminder controls |

---

## Running Locally

Run the entire stack (MySQL 8.4 + Express API + Vite React frontend) with one command from the project root:
```powershell
.\start-local.ps1
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/health`
- **MySQL Shell**:
  ```powershell
  & "C:\Program Files\MySQL\MySQL Shell 8.4\bin\mysqlsh.exe" --sql -h 127.0.0.1 -P 3306 -u root -ppadang_dev_pass -D padangbooking
  ```

### Demo Accounts (Seeded per Venue)
| Role | Email | Password |
|---|---|---|
| Customer | `ahmad@example.com` | `demo1234` |
| Admin | `admin@covearena.my` | `admin1234` |
| Counter staff | `staff@covearena.my` | `staff1234` |
| Field owner | `owner@covearena.my` | `owner1234` |
