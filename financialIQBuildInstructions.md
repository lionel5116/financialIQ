# FinancialIQ Project Blueprint & Claude Instructions

## Overview
**FinancialIQ** is a full-stack personal finance application designed to track bank accounts, CDs, IRAs, retirement accounts (401k/brokerage), home equity, recurring monthly bills, daily expenses, investment portfolios, and travel history, plus a MongoDB-backed notes search.

---

## 1. Tech Stack & Architecture Requirements

### Backend Requirements
- **Language/Runtime:** Plain Node.js (JavaScript). **Strictly NO TypeScript on the backend.**
- **Framework:** Express.js
- **Database:** PostgreSQL (using `pg` driver with parameterized SQL queries)
- **Structure:** Modular structure (`routes/`, `controllers/`, `config/`, `middleware/`)

### Frontend Requirements
- **Language/Framework:** React + TypeScript (configured via Vite)
- **Styling:** Tailwind CSS
- **Visualization:** Recharts (or standard chart library) for asset allocation breakdown charts
- **Exporting Capabilities:** 
  - **CSV Export:** Dynamic generation of investment table data to `.csv` format
  - **PDF Export:** Styled PDF generation (e.g., using `jspdf` and `jspdf-autotable`)

### Repository Structure
Both `frontend` and `backend` must live in the same root directory (Monorepo setup):

```text
financialIQ/
├── INSTRUCTIONS.md
├── package.json              # root: concurrently-based scripts to run both apps together
├── backend/
│   ├── src/
│   │   ├── config/          # DB connections & environment config
│   │   ├── controllers/     # Request handlers & logic
│   │   ├── routes/          # Express routing definitions
│   │   ├── middleware/      # Error handling & middleware
│   │   └── app.js           # Main Express application entry point
│   ├── db/
│   │   ├── seed.sql         # PostgreSQL schema DDL & seed records (snapshot of live data)
│   │   ├── clear.sql        # TRUNCATE every table, keep schema
│   │   └── migrations/      # Additive SQL applied to the live DB (001–004)
│   ├── scripts/             # runSeed.js, clearData.js, snapshotSeed.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # UI components (Tables, Charts, Modals, Sidebar, Logo)
│   │   ├── pages/           # Dashboard, Accounts, Investments, Transactions, RecurringExpenses, Travel, Notes
│   │   ├── services/        # API service layers
│   │   ├── types/           # TypeScript interfaces and types
│   │   ├── utils/           # CSV and PDF export helpers
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── public/
│   │   └── favicon.svg      # financialIQ mark, matches Logo.tsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── tsconfig.json
├── backups/                  # Latest pg_dump backup (financialIQ_YYYYMMDD_HHMMSS.dump)
└── README.md
```

---

## 2. Database Setup

### Local PostgreSQL Database
- Create a local PostgreSQL database with the **same name as the application**: `financialIQ`.
  ```sql
  CREATE DATABASE "financialIQ";
  ```
  Since the name is mixed-case, it must be quoted in SQL and referenced exactly as `financialIQ` (not folded to lowercase) anywhere it's configured, e.g. in `backend/.env` as `PGDATABASE=financialIQ`.
- Connection settings (host, port, database, user, password) must be read from environment variables via `backend/.env`, based on `backend/.env.example`. Never hardcode credentials in source.

### Schema & Seed Data
- Define the schema (tables, constraints, indexes) as DDL in `backend/db/seed.sql`, covering at minimum:
  - `accounts` — bank accounts, CDs, IRAs, 401(k), brokerage accounts, and home equity. `accounts.type` must allow: `checking`, `savings`, `cash`, `cd`, `ira`, `401k`, `brokerage`, `home_equity`. Illiquid types like `home_equity` must count toward net worth / total assets (every account balance does) but must be excluded from any "total cash" aggregation. Include a nullable free-text `notes` column, editable on both the Add and Edit account forms; an update that omits `notes` must leave it unchanged, while sending `null` clears it.
  - `transactions` — daily income/expenses tied to an account. Include a nullable `recurring_expense_id` FK (`ON DELETE SET NULL`) so a transaction generated from a recurring expense can be traced back to it, without deleting transaction history if the recurring expense is later removed.
  - `investments` — investment holdings tied to an account (any account type)
  - `recurring_expenses` — monthly bills: `account_id`, `name`, `category`, `amount` (positive), `day_of_month` (1–31), `active`. Not a scheduler — no cron/background job. Instead, expose an endpoint to generate ("log") the current month's transaction for one recurring expense (reject if one's already been logged this month) and a bulk endpoint to log everything due. Computing "is this logged for the current month" is a query-time `EXISTS` check against `transactions.recurring_expense_id`, not a stored flag.
  - `travels` — trip history, standalone (no FK to `accounts`): `destination`, `year`, `rating` (`EXCELLENT`/`GOOD`/`AVERAGE`/`POOR`), `travel_date`, `airline`, `ap_code`, `hotel`, `status` (`PENDING`/`BOOKED`/`CANCELLED`/`PLANNED`/`COMPLETE`), `booking_code`, `flight_itinerary`, `hotel_itinerary`, `flight_cost`, `hotel_cost`, `girl_cost`, `total_cost`, `notes`. `rating` and `status` are enforced with CHECK constraints. `total_cost` is stored, not derived, because historical totals can include more than the itemized costs. Expose full CRUD at `/api/travels`, with `PUT` as a full replace so cleared fields really clear. Return `travel_date` as a `'YYYY-MM-DD'` string, not a JS Date, so it can't shift a day across timezones.
- The same `seed.sql` file must also insert **test/seed records** for each table so the app has realistic data to develop and demo against immediately after setup (sample accounts across every account type, a handful of transactions, and a handful of investment holdings).
- Provide an `npm run seed` script in `backend/package.json` that runs `seed.sql` against the configured database (drop/recreate tables, then insert the seed rows), so the database can be reset to a known state on demand.

### Clearing Data
- Provide a separate `backend/db/clear.sql` (a `TRUNCATE ... RESTART IDENTITY CASCADE` over every table) and an `npm run clear` script in `backend/package.json` that empties all tables **without** reinserting seed data and without dropping the schema. This is distinct from `npm run seed`: `seed` resets to demo data, `clear` resets to genuinely empty. Since it's destructive, it must never run automatically (e.g. on server start) — only on explicit invocation.

### Schema Migrations
- `backend/db/seed.sql` drops and recreates tables — safe for a fresh database, but **never** run it against a database that already holds real user data, since it discards everything. When the schema changes after real data exists (e.g. adding a new `accounts.type` value), write a one-off, additive SQL file under `backend/db/migrations/` (e.g. `ALTER TABLE ... DROP/ADD CONSTRAINT`) and apply it directly against the existing database instead of reseeding. `seed.sql` should still be updated in the same change so fresh installs get the new schema for free, along with the schema string in `snapshotSeed.js` (which regenerates `seed.sql`), its dump list, and `clear.sql` when a table is added.
- Number migrations sequentially. Current set: `001_add_cash_account_type.sql`, `002_add_home_equity_account_type.sql`, `003_add_recurring_expenses.sql`, `004_add_account_notes_and_travels.sql` (adds `accounts.notes`, creates `travels`, and loads the imported travel history).

### Backup via Snapshot
- Provide an `npm run snapshot` script (`backend/scripts/snapshotSeed.js`) that dumps every live table (`accounts`/`recurring_expenses`/`transactions`/`investments`/`travels`) into `db/seed.sql`, using explicit `id` columns and `setval(...)` calls so ids and foreign-key relationships are restored exactly by a later `npm run seed`. This turns `seed.sql` into the project's own backup/restore file rather than a generic demo dataset.
- Real financial data (balances, institution names, addresses, etc.) is meaningfully more sensitive than application code. If the repository is public, **do not run `npm run snapshot` and commit/push the result without explicit, informed confirmation from the user first** — flag that the repo is public and what the snapshot contains, and let them decide, even under a standing "always push" instruction. That instruction covers routine code changes, not an affirmative decision to publish real PII.

### Full Backups (`pg_dump`)
- Separately from the snapshot, keep a full custom-format `pg_dump` backup in `backups/`, named `financialIQ_YYYYMMDD_HHMMSS.dump`. Keep only the latest dump: delete the old one when making a new one. Restore with `pg_restore --clean --if-exists`.
- The user has confirmed that committing the seed snapshot, the travel history, and the `backups/` dumps to the public repo is intended. The notes data is masked hint data, not real credentials.

---

## 3. Version Control

- The project is checked into GitHub at: `https://github.com/lionel5116/financialIQ.git`, on the `main` branch.
- `.env` files (root, `backend/`, `frontend/`) must never be committed — only `.env.example` templates belong in the repo. Each of the root, `backend/`, and `frontend/` directories must have a `.gitignore` excluding `node_modules/`, `.env`, and build output (e.g. `dist/`).

---

## 4. Root Tooling

- Add a `package.json` at the project root (separate from `backend/package.json` and `frontend/package.json`) whose only job is to orchestrate both apps, using `concurrently`, `kill-port`, and `husky` as devDependencies:
  - `npm run dev` — starts both dev servers together via `concurrently`, with labeled, color-coded output per app.
  - `npm run dev:backend` / `npm run dev:frontend` — proxy to each app's own dev script via `--prefix`.
  - `npm run install:all` — installs dependencies in both `backend/` and `frontend/`.
  - `npm run seed` — proxies to the backend's seed script.
  - `npm run clear` — proxies to the backend's clear script (wipes all data, keeps schema).
  - `npm run snapshot` — proxies to the backend's snapshot script (backs up the live DB into `db/seed.sql`).
  - `npm run build` — proxies to the frontend's production build.
  - `npm run stop` — frees the backend (4000) and frontend (5173) ports via `kill-port`, and also reaps the `node --watch` / `concurrently` supervisor processes so nothing lingers in the background after stopping.
  - `npm run prepare` — the standard npm lifecycle hook name; let `husky` own it so it runs automatically on `npm install` and wires up git hooks.
- Keep dependencies in both `backend/` and `frontend/` current automatically: add a `post-merge` git hook (via `husky`, since `git pull` performs a merge internally) that runs `npm run install:all`. Document clearly that this requires one `npm install` in any given clone before it activates — `core.hooksPath` is local git config, not something version control transmits on its own.

---

## 5. Design System & Branding

- **Theme:** The application uses a single, fixed dark theme — no light/dark toggle. Page background and panel surfaces must be dark (e.g. slate-900 page, slate-800 panels); primary text near-white, secondary text muted gray; one accent color (e.g. emerald) for active nav state, primary actions, and positive values; a distinct color for negative values.
- **Logo:** The app must use the provided `financialIQ` mark (gradient bar-chart icon in a rounded dark square + wordmark, with "IQ" in the accent color) as a reusable component, rendered in the sidebar, and as the browser favicon (icon only). Since the app has no light theme, the logo component must not rely on `dark:` Tailwind variants — render dark-mode styling unconditionally.
- **Navigation:** Use a fixed-width left sidebar (not a top navbar): dark surface, logo at the top, nav items with icons + labels, and a visually distinct active-route state.
- **Dashboard layout:** greeting header → a row of stat cards summarizing net worth, total assets, total cash, current-month expenses, and total recurring monthly commitment → an asset allocation breakdown (by asset class and by account type) paired with an accounts overview list → an investment portfolio summary paired with an income/expense trend chart. The dashboard summary API must supply whatever aggregate fields these widgets need (e.g. total assets, total cash, a time-series of income vs. expenses, a recurring-expense monthly total) in addition to the core net worth / allocation / spend figures. A stat card's accent color must come from a small fixed enum, not be improvised per card — extend the enum when a new card needs a color that isn't already in use elsewhere on the same row.
- **Table totals:** Money tables end in a Total row (`<tfoot>`), and their CSV/PDF exports append the same row. Investments totals cost basis, value, and gain/loss (dollars and %). Travel totals flight, hotel, and total cost with a trip count.
- **Travel page:** a summary table (Year, Travel Date, Airline, AP Code, Booking Code, Status, Flight Cost, Hotel Cost, Total Cost, Rating, Actions) with color-coded status badges, a year filter that the totals and exports follow, and add/edit in a wide modal laid out as a 4-column grid. In that form, Total Cost auto-sums flight + hotel + girl cost until the user types their own total.
- **Chart colors:** Never eyeball chart colors. Assign categorical series colors in a fixed hue order and validate them (contrast, colorblind-safe separation, lightness) against the actual surface color each chart renders on before shipping.