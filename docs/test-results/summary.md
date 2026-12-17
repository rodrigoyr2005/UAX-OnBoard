# Test results summary

Generated: 2026-12-17 18:35 UTC — from the latest local runs (mock GitHub mode).

## Totals

| Level | Tool | Files | Tests | Passed | Failed |
|---|---|---|---|---|---|
| Unit | Vitest | 11 | 92 | 92 | 0 |
| Integration (SQLite + mock connector) | Vitest | 3 | 6 | 6 | 0 |
| System / E2E (incl. accessibility) | Playwright + axe | 5 | 31 | 31 | 0 |
| **Total** | | | **129** | **129** | **0** |

## Coverage of the domain layer (`src/domain`, NFR-04 threshold: 80 % lines)

| Metric | Coverage |
|---|---|
| Lines | 100.00 % (245/245) |
| Statements | 99.31 % (289/291) |
| Functions | 100.00 % (81/81) |
| Branches | 98.17 % (161/164) |

## Accessibility (axe-core, WCAG 2.1 A/AA rules, NFR-05)

| Page | Violations | Serious | Critical |
|---|---|---|---|
| /login | 0 | 0 | 0 |
| /dashboard | 0 | 0 | 0 |
| /employees | 0 | 0 | 0 |
| /employees/[id] | 0 | 0 | 0 |
| /employees/new | 0 | 0 | 0 |
| /tasks | 0 | 0 | 0 |
| /dashboard (360 px) | 0 | 0 | 0 |

Serious + critical violations on key pages: **0**.

## Continuous integration (GitHub Actions)

Latest run on `main`: **success** — 2026-12-17 18:01 UTC, commit `f7f3024` — https://github.com/rodrigoyr2005/UAX-OnBoard/actions/runs/50120791984 (refresh with `npm run ci:status`).

## Performance (NFR-02, target p95 < 500 ms)

Measured 2026-12-17 18:34 UTC with 200 employees and 1423 access tasks, 50 requests per page (production build, `npm run perf:check`).

| Page | p50 (ms) | p95 (ms) | Max (ms) | Result |
|---|---|---|---|---|
| /dashboard | 18 | 26 | 35 | Pass |
| /employees | 47 | 73 | 76 | Pass |
| /tasks (open tasks, default) | 55 | 78 | 89 | Pass |
| /tasks (all statuses) | 99 | 122 | 153 | Pass |

## Files

- `vitest-results.json` — Vitest JSON report (unit + integration)
- `coverage-summary.json` — V8 coverage summary for `src/domain`
- `playwright-results.json` — Playwright JSON report
- `playwright-report/index.html` — Playwright HTML report
- `axe-results.json` — axe results per page
- `perf-results.json` — NFR-02 performance check
- `ci-status.json` — latest CI run on `main`
