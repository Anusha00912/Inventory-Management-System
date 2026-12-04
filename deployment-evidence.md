# Deployment Evidence

| Item | Value |
| --- | --- |
| GitHub repository | https://github.com/Anusha00912/Inventory-Management-System |
| Production URL | https://inventory-management-system-dkm2.onrender.com |
| Deployment platform | Render (web service `inventory-management-system`, Node 24, Ohio, free plan) |
| Environment | Production |
| Database | PostgreSQL on Neon (us-east-2), connected via `DATABASE_URL` in the Render dashboard |
| Deployment date | 2026-12-04 |
| Infrastructure as code | [render.yaml](render.yaml) |

## Live verification

Checked on 2026-12-04 with plain `curl` GET requests (read-only):

| Check | Result |
| --- | --- |
| `GET /api/health` | `200`, body `{"ok":true}`, ~0.7 s |
| `GET /` (React app) | `200`, ~0.7 s |

## Test evidence locations

| Evidence | Location in this repo | Status |
| --- | --- | --- |
| Playwright report - full e2e suite (44 specs, local test database) | [evidence/playwright/latest/](evidence/playwright/latest/index.html), history in [evidence/playwright/history/](evidence/playwright/history/) | Recorded 2026-12-04 (pre-deployment, against a local build) |
| Playwright report - production smoke suite (read-only, deployed app) | `evidence/production/playwright-report/` | **Not yet generated** - run `npm run test:production` and commit the output |
| k6 load test - local run, 50 users, PASS | [perf/reports/2026-12-04T10-22-50-171Z/](perf/reports/2026-12-04T10-22-50-171Z/performance-summary.md) | Recorded 2026-12-04 (local server) |
| k6 load test - earlier baseline against Neon, FAIL (network latency), with analysis | [perf/reports/2026-11-27T15-13-15-288Z/](perf/reports/2026-11-27T15-13-15-288Z/performance-summary.md) | Recorded 2026-11-27 |
| k6 load test - deployed app | `perf/reports/<timestamp>/` after `npm run perf:production` + `npm run perf:publish`; `meta.json` records `"target"` and `"mode": "production"` | **Not yet generated** |

The production Playwright and k6 runs are not yet executed: the machine used to prepare this change had no Node.js or k6 installed. The commands, safety rules and report locations are documented in the README under "Testing the deployed (production) app".

## How a reviewer can verify

1. **Source repository** - the GitHub URL above; this file and `README.md` sit at its root.
2. **Production application** - open https://inventory-management-system-dkm2.onrender.com (the first request may take 30 s+ if the free instance is asleep).
3. **Playwright report** - open `evidence/playwright/latest/index.html` (GitHub shows raw HTML; view it rendered via htmlpreview.github.io), or run `npm run test:production` to regenerate the deployed-app report.
4. **Deployment report** - this file, plus [render.yaml](render.yaml) for the exact service configuration.
