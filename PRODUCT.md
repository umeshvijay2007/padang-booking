# Product Specification — PadangBooking

## Product Overview
**PadangBooking** is a SaaS platform built for football (`11-a-side`, `9-a-side`) and futsal field venues in Malaysia. It eliminates manual WhatsApp chat scheduling and shared spreadsheets by providing a 24/7 online booking page, direct-to-bank deposit enforcement, automated member/off-peak/promo pricing, a front-desk operations console, and owner revenue reports.

## Target Users & Problems Solved
- **Venue Owners & Admins**: Stop double bookings, reduce no-shows through deposits (`RM150` default), track overdue balances, and monitor 7-day field utilisation.
- **Counter Staff**: Manage walk-in/phone bookings, league series, deposit verification, post-match balance collection, cancellations, and slot moves.
- **Players & Teams**: View real-time open slots, see transparent peak/off-peak pricing and referee inclusion, apply membership discounts automatically, and submit payment references.

### Key Pain Points Addressed
1. **Midnight WhatsApp Inquiries**: Teams self-serve 24/7 instead of messaging staff for slot availability.
2. **Uncommitted Bookings & No-Shows**: Deposits hold slots; cancellations inside the notice window (default `48` hours) forfeit deposits automatically.
3. **Gateway Commission Fees**: Customers pay by **DuitNow QR** or **Bank transfer** straight into the venue's own bank account with a traceable transaction reference.

---

## User Roles & Permissions

| Role | Default Landing View | Permissions & Capabilities |
|---|---|---|
| **Guest** | Book a field | Browse fields, dates, and slot rates; view membership tiers; log in or register. |
| **Customer** | Book a field | Book slots, apply credit/promo codes/memberships, pay deposits, view **My bookings**, cancel within notice for credit/refund, and manage bank/contact details. |
| **Counter Staff** | Front desk | View daily schedule, create walk-in/phone/series bookings, record deposits, collect balances, mark no-shows, move/cancel bookings, and manage **Customers**. |
| **Field Owner** | Reports | Executive read-only access to 7-day **Reports** (utilisation & booking value) and **Activity log**. |
| **Admin** | Front desk | Full venue control: Front desk, Customers, **Emails**, Reports, Activity log, **Setup** (fields, rate cards, rules, extras, tiers, promos, blocks), **Plan & payments**, and Customer view. |

---

## Core Product Workflows

1. **Venue Onboarding (`/` → `/app?welcome=1`)**
   - Owner signs up for a **30-day free trial** (no credit card required).
   - Sample fields (`Padang A (FIFA)`, `Padang 9 – 1`, `Padang 9 – 2`), rate cards, membership tiers (`Academy`, `Social Team`), and demo users/bookings are provisioned automatically in MySQL.

2. **Dynamic Pricing Engine**
   - Base rate per field type, day-of-week, and time slot.
   - Automatically picks the better discount between active **Membership** tier (respecting monthly quota and eligible hours/field types) and **Off-peak** rules.
   - Applies valid **Promo codes**, then adds optional **Booking extras** (`Ball required?`, `Referee required?`), and deducts customer **Credit** when enabled.

3. **Direct-to-Bank Payment & Reconciliation**
   - Customers scan the venue's **DuitNow QR** or use **Bank transfer** and enter their transaction reference.
   - Front desk matches references against bank statements and marks balances collected after the match.

4. **Subscription Pricing (MYR)**
   - **30-Day Free Trial**: Full feature access with 7-day, 3-day, and 1-day expiry alerts.
   - **Monthly Plan**: `RM199 / month` (up to 3 fields, unlimited bookings/customers, WhatsApp support).
   - **Yearly Plan**: `RM1,990 / year` (`RM166 / month` equivalent, 2 months free, price locked 12 months).
   - **Concierge Setup Add-on**: One-time `RM500` for done-for-you rate card entry, booking migration, and staff training.
