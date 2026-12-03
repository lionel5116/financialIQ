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

## 2. Local Environment (this machine)

This project is configured to run against a local PostgreSQL server (Postgres.app) rather than Docker:

- **Host:** `localhost`
- **Port:** `5432`
- **Database:** `financialIQ` (mixed-case — created via a client that preserved the case, so it must stay quoted/exact everywhere it's referenced)
- **User:** `postgres`
- **Password:** set in `backend/.env` (gitignored, not committed — see `backend/.env.example` for the shape)

`backend/src/config/db.js` reads these from environment variables (`PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`) via `pg.Pool`, loaded from `backend/.env` by `dotenv`.

To (re)apply the schema and seed data against this database:

```bash
cd backend
npm run seed
```

This drops and recreates `accounts`, `recurring_expenses`, `transactions`, `investments`, and `travels`, then reloads the seed rows from `db/seed.sql`.

To wipe all data back to empty **without** reloading the seed rows (e.g. to start clean before entering real data):

```bash
cd backend
npm run clear
```

This runs `backend/db/clear.sql` — `TRUNCATE TABLE accounts, transactions, investments, travels RESTART IDENTITY CASCADE` (`CASCADE` also empties `recurring_expenses` through its FK to `accounts`), which empties every table and resets their `id` sequences back to 1, without touching the schema. Unlike `npm run seed`, it leaves the database empty rather than repopulating it with demo data. This is destructive and not reversible except by re-running `npm run seed`.

`db/seed.sql` no longer holds generic demo data — it's a real snapshot of this project's actual accounts, kept current via:

```bash
cd backend
npm run snapshot
```

`backend/scripts/snapshotSeed.js` dumps `accounts`, `recurring_expenses`, `transactions`, `investments`, and `travels` straight from the live database into `db/seed.sql`, with explicit `id` columns and `setval(...)` calls so ids and foreign-key relationships come back exactly as they were. Re-running `npm run seed` afterward restores that exact snapshot — this is the project's backup/restore mechanism. **This repo is public** — `npm run snapshot` was run and committed with the user's explicit, informed consent (real balances, institution names, and a home address are in git history as a result). Don't run it and push without checking with the user first if that's ever in question again. The `travels` seed history and the `backups/` dumps are likewise committed with the user's consent, and the notes data (MongoDB / `playground-2.mongodb.js`) is masked hint data rather than real credentials.

#### Full database backups (`pg_dump`)
Separately from the snapshot, full binary backups live in `backups/` (committed, not gitignored), named `financialIQ_YYYYMMDD_HHMMSS.dump` and made with Postgres's custom format:

```bash
set -a && source backend/.env && set +a
/Library/PostgreSQL/18/bin/pg_dump -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" -Fc \
  -f "backups/financialIQ_$(date +%Y%m%d_%H%M%S).dump"
```

`pg_dump` isn't on the `PATH` on this machine — use the full `/Library/PostgreSQL/18/bin/` path. Keep only the latest dump in the repo (delete the old one when making a new one). Restore with `pg_restore -h localhost -U postgres -d financialIQ --clean --if-exists backups/<file>.dump`; `--clean` replaces the current contents of each table.

`accounts.type` allows: `checking`, `savings`, `cash`, `cd`, `ira`, `401k`, `brokerage`, `home_equity`. Once this database holds real data, schema changes (like adding `cash` or `home_equity`) must go through `backend/db/migrations/` — additive SQL run directly against the live database — rather than `npm run seed`, which would drop and discard everything. The migrations applied so far, in order:

| Migration | Change |
|---|---|
| `001_add_cash_account_type.sql` | Adds `cash` to the `accounts.type` CHECK |
| `002_add_home_equity_account_type.sql` | Adds `home_equity` to the `accounts.type` CHECK |
| `003_add_recurring_expenses.sql` | Creates `recurring_expenses`; adds `transactions.recurring_expense_id` |
| `004_add_account_notes_and_travels.sql` | Adds `accounts.notes`; creates `travels` and loads the travel history |

Each migration is paired with the same change to the DDL in both `db/seed.sql` **and** the `SCHEMA` string in `backend/scripts/snapshotSeed.js`, because the snapshot script rewrites `seed.sql` from that string. A new table also has to be added to `snapshotSeed.js`'s dump list and to `db/clear.sql`.

`home_equity` is illiquid — a single balance field representing net home equity (home value minus any mortgage), entered as one number the same way a CD or IRA balance is. It counts toward Net Worth and Total Assets (every account balance does) but is deliberately excluded from Total Cash (`CASH_TYPES` in `backend/src/controllers/dashboardController.js`), unlike `checking`/`savings`/`cash`/`cd`.

### Recurring Expenses
A `recurring_expenses` table (`backend/db/migrations/003_add_recurring_expenses.sql`) tracks monthly bills: `account_id`, `name`, `category`, `amount` (always positive), `day_of_month` (1–31), `active`. `transactions.recurring_expense_id` (nullable FK) links a generated transaction back to the recurring expense that produced it.

- `GET /api/recurring-expenses` computes `logged_this_month` per row via an `EXISTS` subquery against `transactions` for the current calendar month.
- `POST /api/recurring-expenses/:id/log` creates that month's transaction (date = `day_of_month` clamped to the last day of the current month, amount negated), and returns **409** if one's already been logged this month — logging is not a no-op retry, it's a guarded one-time action per month.
- `POST /api/recurring-expenses/log-all` does the same for every active, not-yet-logged recurring expense in one call.
- Deleting a recurring expense does not delete transactions already generated from it (`ON DELETE SET NULL`, not `CASCADE`) — history is preserved.
- The dashboard's `recurringMonthlyTotal` field sums `amount` across all `active` recurring expenses (regardless of whether logged yet).

### Account Notes & Travel
`backend/db/migrations/004_add_account_notes_and_travels.sql` adds a nullable `accounts.notes` (free text, edited in `AccountFormModal`) and a standalone `travels` table (no FK to accounts), seeded with travel history: `destination`, `year`, `rating` (`EXCELLENT`/`GOOD`/`AVERAGE`/`POOR`), `travel_date`, `airline`, `ap_code`, `hotel`, `status` (`PENDING`/`BOOKED`/`CANCELLED`/`PLANNED`/`COMPLETE`), `booking_code`, `flight_itinerary`, `hotel_itinerary`, `flight_cost`, `hotel_cost`, `girl_cost`, `total_cost`, `notes`.

- `PUT /api/accounts/:id` only changes `notes` when the body includes the key, so omitting it preserves the value and sending `null` clears it (other account fields still use `COALESCE`).
- `PUT /api/travels/:id` is a full replace of every editable field, since the form always sends them all.
- `travel_date` is returned as a `'YYYY-MM-DD'` string (`to_char`) rather than a JS Date, so it can't shift a day across timezones.
- `total_cost` is stored independently, not computed: imported history often has a total larger than flight + hotel. In `TravelFormModal` the total auto-sums the cost fields until the user types a total of their own; existing records whose total ≠ the sum open in manual mode.
- The Travel page has a year filter; the totals footer and CSV/PDF exports reflect the filtered rows. Totals include every row shown, cancelled trips included.
- `destination` was not in the original CSV import; it was derived from `ap_code` (`MDE` → Medellín, Colombia; `SJO` → San José, Costa Rica). Blank imported costs were stored as `0`.
- Shared travel helpers (`formatTravelDate`, `travelTotals`) live in `frontend/src/utils/travel.ts`, not in a component file, so React fast refresh keeps working (oxlint's `only-export-components` rule).

### Table totals
The Investments and Travel tables both end in a `<tfoot>` Total row. Investments totals cost basis, value, and gain/loss (dollars and %); Travel totals flight, hotel, and total cost plus a trip count. Both pages' CSV/PDF exports append the same Total row, and the Investments exports also include a Gain/Loss column.

`Modal` takes an optional `size` (`'md'` default, `'xl'` for the travel form's 4-column grid), and its body scrolls (`max-h-[90vh]`) so tall forms stay reachable.

`TRANSACTION_CATEGORIES` (`frontend/src/utils/format.ts`) is shared between `TransactionFormModal` and `RecurringExpenseFormModal` — it now includes `insurance` alongside `income`, `housing`, `groceries`, `utilities`, `transportation`, `dining`, `subscriptions`, `interest`, `healthcare`, `other`.

---

## 3. Version Control

- **Repository:** [github.com/lionel5116/financialIQ](https://github.com/lionel5116/financialIQ.git)
- **Default branch:** `main`
- `.env` files (root, `backend/`, `frontend/`) are gitignored and were never committed — the repo carries only `.env.example` templates. Clone + copy the examples + fill in local credentials to get running.
- Root `.gitignore` covers root-level `node_modules/`, `.env`, `.DS_Store`, and logs; `backend/.gitignore` and `frontend/.gitignore` cover their own `node_modules/`, build output (`dist/`), and env files.

---

## 4. Root Tooling

The root `package.json` doesn't run either app itself — it orchestrates both via `concurrently`, `kill-port`, and `husky` (devDependencies):

| Script | What it does |
|---|---|
| `npm run dev` | Runs `dev:backend` and `dev:frontend` together via `concurrently`, labeled/color-coded (`[backend]` blue, `[frontend]` magenta) |
| `npm run dev:backend` / `npm run dev:frontend` | Proxy to each app's own `npm run dev` via `--prefix` |
| `npm run install:all` | Installs dependencies in both `backend/` and `frontend/` |
| `npm run seed` | Proxies to `backend`'s seed script |
| `npm run clear` | Proxies to `backend`'s clear script — wipes all data, keeps the schema |
| `npm run snapshot` | Proxies to `backend`'s snapshot script — dumps the live DB into `db/seed.sql` |
| `npm run build` | Proxies to `frontend`'s production build |
| `npm run stop` | Frees ports 4000 (backend) and 5173 (frontend) via `kill-port`, then reaps the lingering `node --watch` and `concurrently` supervisor processes so nothing idles in the background |
| `npm run prepare` | Runs automatically on `npm install` — sets `core.hooksPath` to `.husky/_` so the git hooks below take effect |

**Git hooks** (`.husky/`, requires one `npm install` in a clone to activate — `core.hooksPath` is a local git config, not something a clone gets "for free"): `post-merge` runs `npm run install:all`. `git pull` performs a merge internally, so this fires after every pull that brings in new commits, keeping both apps' dependencies current without a manual step. Verified 2026-08-15 with a real clone/pull cycle (rolled back a commit, deleted `node_modules`, pulled forward, confirmed `install:all` ran and `node_modules` came back).

---

## 5. Design System & Branding

- **Theme:** Fixed dark theme app-wide (not a light/dark toggle). Page background `slate-900`; panel/card surfaces `slate-800/60` with `border-white/5`; primary text `white`; secondary text `slate-400`/`slate-500`; accent color `emerald-500`/`emerald-400` (active nav state, primary buttons, positive values). Negative values use `rose-400`.
- **Logo:** `frontend/src/components/Logo.tsx` renders the financialIQ mark (gradient bar-chart icon in a rounded dark square + "financial**IQ**" wordmark, IQ in emerald) and is used in the `Sidebar`. `frontend/public/favicon.svg` carries the same mark (icon only) for the browser tab. The component always renders in dark mode — no `dark:` Tailwind variants, since the app has no light theme to fall back to.
- **Navigation:** A fixed-width left `Sidebar` (`frontend/src/components/Sidebar.tsx`), not a top navbar. Dark `slate-950` surface, logo at the top, nav items with `lucide-react` icons (`LayoutDashboard`, `Wallet`, `TrendingUp`, `Receipt`, `Repeat`, `Plane` for Travel, `StickyNote`) + label, active route highlighted with an emerald background/text tint.
- **Dashboard layout:** greeting header (page label + heading + date) → 5 stat cards (Net Worth, Total Assets, Total Cash, Expenses This Month, Recurring / Month) → a two-panel row (Asset Allocation Breakdown: two donuts, by asset class and by account type + Accounts Overview list) → a second two-panel row (Investment Portfolio Summary table + Expense & Income Trend bar chart). The backend `/api/dashboard/summary` endpoint supplies `totalAssets`, `totalCash`, a per-day `incomeExpenseTrend` array, and `recurringMonthlyTotal` to back these widgets, in addition to the pre-existing `netWorth`, `investmentsTotal`, `allocationByAssetClass`, `accountsByType`, and `monthToDateSpend`.
- `StatCard`'s `accent` prop is a fixed enum (`emerald`/`sky`/`violet`/`amber`/`rose`) — adding a 6th stat card means adding a 6th accent color there, not reusing one.
- **Chart colors:** never eyeballed. Categorical series colors are assigned in a fixed hue order and validated against the actual dark card-surface color they render on (CVD-safe separation, contrast, lightness band) before shipping — see `AllocationChart.tsx` and `IncomeExpenseChart.tsx` for the validated hex values in use.


## MongoDB (Notes search)

A `/notes` screen (`frontend/src/pages/Notes.tsx`, linked from the `Sidebar`) searches saved notes by title as-you-type (debounced, case-insensitive, like-search — not exact match) and shows a single detail view for one result or a click-to-expand card grid for several, via `frontend/src/services/notes.ts`.

The backend (`backend/src/config/mongo.js`, `backend/src/controllers/notesController.js`, `GET /api/notes?title=`) queries the `AssetManagement2022` database's `notes` collection (`Title`, `Category`, `Note` fields) on MongoDB Atlas, doing a case-insensitive `$regex` match on `Title` (regex-escaped; empty/missing `title` returns all notes). The real connection string lives only in `backend/.env` as `MONGODB_URI` (gitignored, not committed) — see `backend/.env.example` for the shape (`mongodb+srv://<user>:<password>@<cluster-host>/`). This repo is public, so the credential itself is never written here.

`playground-2.mongodb.js` (root) is a scratch file for the MongoDB VS Code extension — ad hoc queries against the same Atlas cluster, not part of the app. `.vscode/settings.json` holds that extension's preset connection (a harmless `mongodb://localhost:27017` placeholder, not the real Atlas credential).