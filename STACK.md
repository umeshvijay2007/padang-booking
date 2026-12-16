# Technology Stack — PadangBooking

## Frontend (`padangbooking-react/`)
- **Framework**: React (`^19.x` installed) with functional components and Hooks (`useState`, `useEffect`, `useRef`)
- **Routing**: `react-router-dom` (`^7.18.7`)
- **Build Tool**: Vite (`^8.4.0`) + TypeScript compiler check (`tsc && vite build`)
- **Styling**: Plain CSS3 (`public/css/landing.css`, `public/css/app.css`) with CSS Custom Properties (`--bg`, `--surface`, `--pitch`, `--peak`, `--busy`, `--warn`, `--ok`), `viewport-fit=cover` safe-area insets, and automatic + manual dark mode (`@media (prefers-color-scheme: dark)` and `[data-theme="dark"]`).
- **Typography**: Google Fonts — `Barlow Condensed` (500, 600, 700) for display headings and `Figtree` (400, 500, 600, 700) for body/UI.

---

## Backend (`padangbooking-api/`)
- **Runtime**: Node.js (`v24.13.0` local environment)
- **Web Framework**: Express (`^4.21.2`)
- **Database Driver**: `mysql2` (`^3.11.5`, promise pool)
- **Authentication & Security**:
  - `bcryptjs` (`^2.4.3`) for password hashing
  - `jsonwebtoken` (`^9.0.2`) for 30-day JWT tokens
  - `helmet` (`^8.0.0`) for HTTP security headers
  - `cors` (`^2.8.5`) for origin control
- **Email & Config**: `nodemailer` (`^6.9.16`), `dotenv` (`^16.4.7`), `nodemon` (`^3.1.9` dev)

---

## Database
- **Engine**: MySQL Community Server `8.4.9` (`InnoDB`)
- **Character Set & Collation**: `utf8mb4` / `utf8mb4_unicode_ci`
- **Local Admin CLI**: MySQL Shell `8.4.10` (`mysqlsh.exe`)

---

## Local Tooling & Deployment Targets
- **Local One-Click Runner**: `start-local.ps1` (starts MySQL 8.4 on `:3306`, Express API on `:5000`, and Vite on `:5173`).
- **Production Hosting**:
  - **Hostinger VPS (Ubuntu + Nginx + PM2 + MySQL + Certbot SSL)** — serves `padangbooking-react/dist` statically and proxies `/api` to `padangbooking-api` on port `5000`.
  - **Hostinger Business/Cloud (hPanel)** — MySQL via phpMyAdmin, Node.js app runner for `padangbooking-api`, and `public_html/` for `padangbooking-react/dist`.
