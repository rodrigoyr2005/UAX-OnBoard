# Test results summary

Generated: 2026-12-17 17:57 UTC — from the latest local runs (mock GitHub mode).

## Totals

| Level | Tool | Files | Tests | Passed | Failed |
|---|---|---|---|---|---|
| Unit | Vitest | 11 | 86 | 86 | 0 |
| Integration (SQLite + mock connector) | Vitest | 3 | 6 | 6 | 0 |
| System / E2E (incl. accessibility) | Playwright + axe | 4 | 23 | 23 | 0 |
| **Total** | | | **115** | **115** | **0** |

## Coverage of the domain layer (`src/domain`, NFR-04 threshold: 80 % lines)

| Metric | Coverage |
|---|---|
| Lines | 100.00 % (228/228) |
| Statements | 99.25 % (267/269) |
| Functions | 100.00 % (76/76) |
| Branches | 97.94 % (143/146) |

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

Latest run on `main`: **success** — 2026-12-17 17:46 UTC, commit `622db6b` — https://github.com/rodrigoyr2005/UAX-OnBoard/actions/runs/50117742507 (refresh with `npm run ci:status`).

## Performance (NFR-02, target p95 < 500 ms)

Measured 2026-12-17 17:27 UTC with 200 employees and 1423 access tasks, 50 requests per page (production build, `npm run perf:check`).

| Page | p50 (ms) | p95 (ms) | Max (ms) | Result |
|---|---|---|---|---|
| /dashboard | 19 | 28 | 39 | Pass |
| /employees | 51 | 69 | 75 | Pass |
| /tasks (open tasks, default) | 70 | 90 | 97 | Pass |
| /tasks (all statuses) | 107 | 129 | 138 | Pass |

## Files

- `vitest-results.json` — Vitest JSON report (unit + integration)
- `coverage-summary.json` — V8 coverage summary for `src/domain`
- `playwright-results.json` — Playwright JSON report
- `playwright-report/index.html` — Playwright HTML report
- `axe-results.json` — axe results per page
- `perf-results.json` — NFR-02 performance check
- `ci-status.json` — latest CI run on `main`
