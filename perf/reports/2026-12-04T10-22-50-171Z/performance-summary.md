# Performance summary — 2026-12-04T10:22:53.693Z

**Result: PASS ✅** — all thresholds met

Profile: 50 VUs · ramp 30s · hold 4m30s · think time 2s · thresholds avg<500ms, p95<1000ms, errors<1%
Environment: Windows_NT 10.0.26100, 4 CPUs, Node v22.14.0, k6.exe v0.54.0 (commit/baba871c8a, go1.23.1, windows/amd64), test DB host localhost. Load generator and server share this machine.

## Headline
| Metric | Value | Threshold | Status |
|---|---|---|---|
| Average response time | 4.3 ms | < 500 ms | ✅ |
| P95 response time | 7.4 ms | < 1000 ms | ✅ |
| P99 / max | 9.0 ms / 59.0 ms | – | – |
| Requests per second | 25.17 (8042 requests) | – | – |
| Error rate (failed requests) | 0.00% | < 1% | ✅ |
| Functional checks passed | 100.00% | > 99% | ✅ |

## Per workflow
| Workflow | Requests | Avg | P95 | Max | Errors | Status |
|---|---|---|---|---|---|---|
| dashboard | 1462 | 2.4 ms | 3.4 ms | 14.0 ms | 0.00% | ✅ |
| product_listing | 731 | 3.0 ms | 3.9 ms | 15.6 ms | 0.00% | ✅ |
| search_products | 731 | 3.0 ms | 3.7 ms | 57.9 ms | 0.00% | ✅ |
| add_product | 731 | 5.4 ms | 7.0 ms | 20.6 ms | 0.00% | ✅ |
| edit_product | 731 | 5.8 ms | 7.5 ms | 15.8 ms | 0.00% | ✅ |
| stock_in | 731 | 6.4 ms | 8.5 ms | 12.0 ms | 0.00% | ✅ |
| stock_out | 731 | 6.9 ms | 8.7 ms | 49.9 ms | 0.00% | ✅ |
| transaction_history | 731 | 3.0 ms | 4.0 ms | 11.2 ms | 0.00% | ✅ |
| reports | 731 | 3.0 ms | 4.0 ms | 16.4 ms | 0.00% | ✅ |
| delete_product | 731 | 5.7 ms | 7.3 ms | 59.0 ms | 0.00% | ✅ |

## Latency over time
| Minute (UTC) | Requests | Avg | P95 |
|---|---|---|---|
| 10:22 | 30 | 2.9 ms | 3.7 ms |
| 10:23 | 1418 | 4.4 ms | 7.7 ms |
| 10:24 | 1644 | 4.3 ms | 7.1 ms |
| 10:25 | 1644 | 4.1 ms | 7.0 ms |
| 10:26 | 1645 | 4.1 ms | 7.4 ms |
| 10:27 | 1587 | 4.4 ms | 7.7 ms |
| 10:28 | 74 | 4.6 ms | 7.3 ms |

## Data and resources
- Data before → after: {"products":5,"purchases":5,"sales":5,"movements":10} → {"products":5,"purchases":5,"sales":5,"movements":10} (each iteration cleans up after itself; a drift means leftovers)
- `GET /api/state` payload: avg 21.3 KB, max 28.4 KB. Every mutation returns the same full state.
- Average response size across all requests: 19.8 KB
- App server process: CPU avg 7% / peak 13% of one core; memory peak 90 MB

## Observations
- Slowest by P95: stock_out (8.7 ms), stock_in (8.5 ms), edit_product (7.5 ms); fastest: dashboard (3.4 ms).
- Writes average 6.0 ms vs reads 2.9 ms (2.1x).
- First vs last full minute: avg 4.4 ms → 4.4 ms — stable.
- The Node process averaged only 7% of a core: time is going to waiting (database round-trips / network), not CPU.

## Change since previous run (2026-12-04T10-22-12-103Z)
- Avg 4.9 ms → 4.3 ms; P95 8.5 ms → 7.4 ms; req/s 3.59 → 25.17
