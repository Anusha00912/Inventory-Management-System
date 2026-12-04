# Inventory Management System

A simple, single-deployable web app for tracking products, stock levels, purchases, sales, and inventory movements. One Node.js process serves both the REST API and the React frontend, backed by PostgreSQL.

## Live Application

| | |
| --- | --- |
| **Production URL** | https://inventory-management-system-dkm2.onrender.com |
| **Health check** | https://inventory-management-system-dkm2.onrender.com/api/health |
| **Source repository** | https://github.com/Anusha00912/Inventory-Management-System |
| **Deployment evidence** | [deployment-evidence.md](deployment-evidence.md) |

### Deployment details

- **Hosting:** [Render](https://render.com) web service `inventory-management-system` (Node 24, Ohio region, free plan), defined as code in [render.yaml](render.yaml). Build: `npm ci --include=dev && npm run build`; start: `npm start`; health check: `/api/health`.
- **Database:** managed PostgreSQL on Neon (us-east-2), supplied to the service through the `DATABASE_URL` environment variable set in the Render dashboard (never committed).
- **Single artifact:** one Node.js process serves both the REST API and the built React app.
- **Safety:** `ALLOW_RESET` is intentionally unset, so `POST /api/reset` returns 403 in production.
- **Free-plan behaviour:** the instance sleeps after 15 minutes idle; the first request after that can take 30 s or more while it wakes.

## Project Overview

Stock levels are never stored directly. They are derived from an append-only ledger of **inventory movements** (purchases, sales, and manual adjustments), so every change in stock is traceable. The server enforces business rules such as preventing overselling and duplicate SKUs, and uses database transactions with row locking to stay correct under concurrent requests.

## Features

- **Dashboard** – product count, stock value, total sales and purchases, and low-stock alerts
- **Products** – add, edit, delete, and search products; manual stock adjustments with a reason
- **Purchases** – record incoming stock with supplier and unit cost
- **Sales** – record outgoing stock; sales exceeding available stock are rejected
- **Movements** – full ledger filterable by type and product
- **Validation** – server-side input checks and unique (case-insensitive) SKUs
- **Single artifact** – Express serves the built React app and the API from one port

## Technology Stack

| Layer     | Technology                          |
| --------- | ----------------------------------- |
| Frontend  | React 18, Vite                      |
| Backend   | Node.js, Express                    |
| Database  | PostgreSQL (tested on Neon) via `pg` |

## Installation Steps

**Prerequisites:** Node.js 20+ and a PostgreSQL database.

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/Anusha00912/Inventory-Management-System.git
   cd Inventory-Management-System
   npm install
   ```
2. Configure the database connection:
   ```bash
   cp .env.example .env
   # edit .env and set DATABASE_URL
   ```
3. Run in development (Express with embedded Vite, hot reload) at http://localhost:3000:
   ```bash
   npm run dev
   ```
4. Or build and run for production:
   ```bash
   npm run build
   npm start
   ```

Tables are created automatically on first start, and sample data is loaded into an empty database.

**Configuration**

| Variable       | Description                         | Default |
| -------------- | ----------------------------------- | ------- |
| `DATABASE_URL` | PostgreSQL connection string        | –       |
| `PORT`         | Port the server listens on          | `3000`  |

## Testing

Both suites need a **dedicated test database** (never the application's own); each refuses to run if its database matches the app's `DATABASE_URL`, and wipes and re-seeds that database.

### UI regression tests (Playwright, headed)
```bash
npx playwright install chromium
cp .env.e2e.example .env.e2e      # set E2E_DATABASE_URL to a test database
npm run test:e2e                  # also: test:e2e:ui
```
44 specs cover the dashboard, products, sales, purchases, the movements ledger, persistence, the API contract, and an isolation canary. They run in a visible browser by design.

#### Viewing the Playwright report

Every `test:e2e` run writes a live HTML report to `playwright-report/` (gitignored — a generated,
per-run artifact, same spirit as `perf/results/` below), **and automatically publishes a copy to
`evidence/playwright/`**, which *is* tracked in git — so a reviewer can see pass/fail results on
GitHub without installing anything or running the suite themselves.

| Location                                 | Tracked in git? | What it is                                                                 |
| ----------------------------------------- | --------------- | --------------------------------------------------------------------------- |
| `playwright-report/`                      | No               | The live report from the most recent run. View interactively with `npm run report`. |
| `evidence/playwright/latest/`             | **Yes**          | Auto-updated copy of the most recent run — link reviewers here.           |
| `evidence/playwright/history/<timestamp>/`| **Yes**          | One snapshot per run, kept as an audit trail.                             |

| Command                      | Effect                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------ |
| `npm run test:e2e`           | Runs the suite, regenerates `playwright-report/`, and publishes to `evidence/playwright/` — no extra step needed. |
| `npm run report`             | Opens the latest local report. Errors with setup instructions if none exists yet. |
| `npm run report:regenerate`  | Re-runs the suite, publishes, and opens the report locally in one command.    |
| `npm run report:publish`     | Re-publishes `playwright-report/` to `evidence/playwright/` without re-running tests. |

Publishing skips trace/video attachments (they can be large) to keep the repo small — view those
interactively via `npm run report` instead. If a run crashes before Playwright writes a new report
(e.g. a missing `.env.e2e`), nothing is published and `evidence/playwright/` keeps showing the last
good run.

To get a report onto GitHub: `npm run test:e2e`, then `git add evidence/playwright && git commit`
(and push). GitHub only shows raw HTML as source, not rendered — link it through
[htmlpreview.github.io](https://htmlpreview.github.io) the same way the perf report below does, e.g.
`https://htmlpreview.github.io/?https://github.com/<org>/<repo>/blob/main/evidence/playwright/latest/index.html`.

`history/` grows by one folder per run that gets committed — if that's run often in CI, prune old
snapshots periodically (e.g. keep the last N) before committing, same way you'd manage `perf/reports/`.

### Load tests (k6)
Install [k6](https://k6.io/docs/get-started/installation/), then:
```bash
cp .env.perf.example .env.perf    # set PERF_DATABASE_URL to a test database
npm run perf:smoke                # ~25s validation run
npm run perf                      # 50 users, 30s ramp, 5 min total, 2s think time
```
Thresholds: average < 500 ms, P95 < 1000 ms, errors < 1%. Each run writes an HTML report, JSON results and a summary to `perf/results/<timestamp>/`. Override settings with flags, e.g. `node perf/run.mjs --vus 100 --duration 2m --p95 800`.

### Latest load-test results
Local run (50 users, 5 min, test DB on the same machine as the server): **PASS**, avg 4.3 ms, P95 7.4 ms, 25.17 req/s, 0% errors.
- [Performance summary](perf/reports/2026-12-04T10-22-50-171Z/performance-summary.md)
- [Interactive HTML report](https://htmlpreview.github.io/?https://github.com/Anusha00912/Inventory-Management-System/blob/main/perf/reports/2026-12-04T10-22-50-171Z/report.html) (GitHub shows .html as source; this opens it rendered)

Earlier baseline run (50 users, 5 min, test DB on Neon): **FAIL** against the thresholds, avg 9.9 s, P95 18.2 s, 3.6 req/s — the gap versus the local run above is network round-trip latency to a remote database, not a code regression.
- [Performance summary](perf/reports/2026-11-27T15-13-15-288Z/performance-summary.md)
- [Bottleneck analysis](perf/reports/2026-11-27T15-13-15-288Z/ANALYSIS.md)
- [Interactive HTML report](https://htmlpreview.github.io/?https://github.com/Anusha00912/Inventory-Management-System/blob/main/perf/reports/2026-11-27T15-13-15-288Z/report.html) (GitHub shows .html as source; this opens it rendered)

Publish a new run with `npm run perf:publish` (copies a trimmed, host-redacted set into `perf/reports/`).

### Testing the deployed (production) app

The full suites above reset and re-seed a database, so they must **not** be pointed at production. Use the dedicated, production-safe modes instead.

**Playwright (read-only smoke suite)** - config: [playwright.production.config.js](playwright.production.config.js), specs: [tests/production/](tests/production/smoke.spec.js). It only issues GET requests and navigates the UI; nothing is created, edited or deleted. No `.env.e2e` or test database is needed.
```bash
npx playwright install chromium
npm run test:production
# another host:  PRODUCTION_URL=https://example.onrender.com npm run test:production   (PowerShell: $env:PRODUCTION_URL=...)
```
The HTML report is written to `evidence/production/playwright-report/` (tracked in git).

**k6 load test against production** - the runner talks only to the live URL (no local server, no database access, no reset). Each virtual user creates a `K6-` product, exercises the workflows and deletes it again, so it *does* write to the live database for the duration of the run. It refuses to start without `--confirm-production`. Start with the smoke run:
```bash
npm run perf:production:smoke     # 2 users, ~25s
npm run perf:production           # 50 users, 5 min (same thresholds); tune with --vus / --duration / --p95
```
Results go to `perf/results/<timestamp>/` and are published with `npm run perf:publish`; `meta.json` and `performance-summary.md` record the production target URL. Expect higher latency than the local run: the path includes the public internet, a free-tier Render instance, and Render-to-Neon database round-trips.

## Deployment Evidence

| | |
| --- | --- |
| Deployment Platform | Render |
| Environment | Production |
| Production URL | https://inventory-management-system-dkm2.onrender.com |
| Deployment Date | 2026-12-04 |
| Database | PostgreSQL (Neon) |
| Source Repository | https://github.com/Anusha00912/Inventory-Management-System |

Full details, test-evidence locations and verification status: [deployment-evidence.md](deployment-evidence.md).

## Future Enhancements

- User authentication and role-based access
- Multiple warehouses / locations
- Delete or reverse purchases and sales
- CSV import/export and printable reports
- Charts and sales/stock trend analytics
- Barcode scanning and supplier management
- Automated tests and CI pipeline
