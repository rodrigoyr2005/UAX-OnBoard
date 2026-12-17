/**
 * Collects the results of the last test runs into docs/test-results/ (npm run test:report):
 * Vitest JSON, coverage summary, Playwright JSON + HTML report, axe results → summary.md.
 * Run after `npm run test:coverage` and `npm run test:e2e`. It never invents numbers: missing
 * inputs are reported as "not run".
 */
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT = path.resolve("docs/test-results");

function readJson<T>(file: string): T | null {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : null;
}

interface VitestReport {
  numTotalTests: number;
  numPassedTests: number;
  numFailedTests: number;
  numTotalTestSuites: number;
  testResults: { name: string; assertionResults: { status: string }[] }[];
}
interface CoverageSummary {
  total: Record<
    "lines" | "statements" | "functions" | "branches",
    { pct: number; covered: number; total: number }
  >;
}
interface PlaywrightReport {
  suites: unknown[];
  stats: {
    expected: number;
    unexpected: number;
    flaky: number;
    skipped: number;
    duration: number;
    startTime: string;
  };
}
interface AxeEntry {
  page: string;
  violations: number;
  serious: number;
  critical: number;
}

if (existsSync("coverage/coverage-summary.json")) {
  cpSync("coverage/coverage-summary.json", path.join(OUT, "coverage-summary.json"));
}
if (existsSync("playwright-report")) {
  rmSync(path.join(OUT, "playwright-report"), { recursive: true, force: true });
  cpSync("playwright-report", path.join(OUT, "playwright-report"), { recursive: true });
}

const vitest = readJson<VitestReport>(path.join(OUT, "vitest-results.json"));
const coverage = readJson<CoverageSummary>(path.join(OUT, "coverage-summary.json"));
const playwright = readJson<PlaywrightReport>(path.join(OUT, "playwright-results.json"));
const axe = readJson<AxeEntry[]>(path.join(OUT, "axe-results.json"));
interface PerfReport {
  generatedAt: string;
  employees: number;
  tasks: number;
  samples: number;
  pages: { path: string; p50: number; p95: number; max: number }[];
}
const perf = readJson<PerfReport>(path.join(OUT, "perf-results.json"));
const ci = readJson<{ conclusion: string; url: string; commit: string; date: string }>(
  path.join(OUT, "ci-status.json"),
);

const byLevel = (level: string) => {
  const files =
    vitest?.testResults.filter((r) => r.name.replace(/\\/g, "/").includes(`/tests/${level}/`)) ?? [];
  const tests = files.flatMap((f) => f.assertionResults);
  return {
    files: files.length,
    tests: tests.length,
    passed: tests.filter((t) => t.status === "passed").length,
  };
};
const unit = byLevel("unit");
const integration = byLevel("integration");
const e2eTotal = playwright
  ? playwright.stats.expected + playwright.stats.unexpected + playwright.stats.flaky
  : 0;
const pct = (key: keyof CoverageSummary["total"]) =>
  coverage
    ? `${coverage.total[key].pct.toFixed(2)} % (${coverage.total[key].covered}/${coverage.total[key].total})`
    : "not run";

const lines = [
  "# Test results summary",
  "",
  `Generated: ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC — from the latest local runs (mock GitHub mode).`,
  "",
  "## Totals",
  "",
  "| Level | Tool | Files | Tests | Passed | Failed |",
  "|---|---|---|---|---|---|",
  `| Unit | Vitest | ${unit.files} | ${unit.tests} | ${unit.passed} | ${unit.tests - unit.passed} |`,
  `| Integration (SQLite + mock connector) | Vitest | ${integration.files} | ${integration.tests} | ${integration.passed} | ${integration.tests - integration.passed} |`,
  playwright
    ? `| System / E2E (incl. accessibility) | Playwright + axe | ${playwright.suites.length} | ${e2eTotal} | ${playwright.stats.expected} | ${playwright.stats.unexpected} |`
    : "| System / E2E | Playwright | — | not run | — | — |",
  `| **Total** | | | **${unit.tests + integration.tests + e2eTotal}** | **${unit.passed + integration.passed + (playwright?.stats.expected ?? 0)}** | **${unit.tests - unit.passed + integration.tests - integration.passed + (playwright?.stats.unexpected ?? 0)}** |`,
  "",
  "## Coverage of the domain layer (`src/domain`, NFR-04 threshold: 80 % lines)",
  "",
  "| Metric | Coverage |",
  "|---|---|",
  `| Lines | ${pct("lines")} |`,
  `| Statements | ${pct("statements")} |`,
  `| Functions | ${pct("functions")} |`,
  `| Branches | ${pct("branches")} |`,
  "",
  "## Accessibility (axe-core, WCAG 2.1 A/AA rules, NFR-05)",
  "",
  "| Page | Violations | Serious | Critical |",
  "|---|---|---|---|",
  ...(axe ?? []).map((a) => `| ${a.page} | ${a.violations} | ${a.serious} | ${a.critical} |`),
  "",
  axe
    ? `Serious + critical violations on key pages: **${axe.reduce((n, a) => n + a.serious + a.critical, 0)}**.`
    : "Accessibility checks: not run.",
  "",
  "## Continuous integration (GitHub Actions)",
  "",
  ci
    ? `Latest run on \`main\`: **${ci.conclusion}** — ${ci.date}, commit \`${ci.commit}\` — ${ci.url} (refresh with \`npm run ci:status\`).`
    : "No CI run on `main` recorded (`npm run ci:status`).",
  "",
  "## Performance (NFR-02, target p95 < 500 ms)",
  "",
  ...(perf
    ? [
        `Measured ${perf.generatedAt} with ${perf.employees} employees and ${perf.tasks} access tasks, ${perf.samples} requests per page (production build, \`npm run perf:check\`).`,
        "",
        "| Page | p50 (ms) | p95 (ms) | Max (ms) | Result |",
        "|---|---|---|---|---|",
        ...perf.pages.map(
          (p) => `| ${p.path} | ${p.p50} | ${p.p95} | ${p.max} | ${p.p95 < 500 ? "Pass" : "Fail"} |`,
        ),
      ]
    : ["Not measured (stretch goal)."]),
  "",
  "## Files",
  "",
  "- `vitest-results.json` — Vitest JSON report (unit + integration)",
  "- `coverage-summary.json` — V8 coverage summary for `src/domain`",
  "- `playwright-results.json` — Playwright JSON report",
  "- `playwright-report/index.html` — Playwright HTML report",
  "- `axe-results.json` — axe results per page",
  "- `perf-results.json` — NFR-02 performance check",
  "- `ci-status.json` — latest CI run on `main`",
  "",
];
writeFileSync(path.join(OUT, "summary.md"), lines.join("\n"));
console.log(lines.slice(0, 14).join("\n"));
