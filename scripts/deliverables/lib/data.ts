/**
 * Real project data used by the Word and PowerPoint generators. Everything here is read from
 * the repository (test reports, git history, AI log, source tree) — nothing is invented.
 */
import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(__dirname, "..", "..", "..");
const rel = (...parts: string[]) => path.join(ROOT, ...parts);

function readJson<T>(file: string): T | null {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : null;
}

export const PROJECT = {
  title: "OnBoard — Access Lifecycle Manager",
  subtitle: "Capstone Project — Checkpoint 3",
  course: "Planning and Management of IT Projects",
  degree: "Degree in Computer Engineering (4th year)",
  university: "Universidad Alfonso X el Sabio (UAX)",
  year: "Academic year 2026/27",
  team: ["Rodrigo Yepes Rubio", "Gabriel Hernanz", "[Team member 3 — TBC]"],
  repoUrl: "https://github.com/rodrigoyr2005/UAX-OnBoard",
  pitchDate: "Monday 21 December 2026",
};

// ---------------------------------------------------------------- tests

export interface TestCase {
  level: "Unit" | "Integration" | "E2E";
  file: string;
  suite: string;
  title: string;
  passed: boolean;
}

interface VitestReport {
  numTotalTests: number;
  numPassedTests: number;
  numFailedTests: number;
  startTime: number;
  testResults: { name: string; assertionResults: { ancestorTitles: string[]; title: string; status: string }[] }[];
}
interface PwSpec {
  title: string;
  ok: boolean;
}
interface PwSuite {
  title: string;
  file: string;
  specs?: PwSpec[];
  suites?: PwSuite[];
}
interface PwReport {
  suites: PwSuite[];
  stats: { expected: number; unexpected: number; flaky: number; skipped: number; startTime: string; duration: number };
}
export interface AxeEntry {
  page: string;
  violations: number;
  serious: number;
  critical: number;
}
interface Coverage {
  total: Record<"lines" | "statements" | "functions" | "branches", { pct: number; covered: number; total: number }>;
}

const vitest = readJson<VitestReport>(rel("docs/test-results/vitest-results.json"));
const playwright = readJson<PwReport>(rel("docs/test-results/playwright-results.json"));
export const axe = readJson<AxeEntry[]>(rel("docs/test-results/axe-results.json")) ?? [];
export const coverage = readJson<Coverage>(rel("docs/test-results/coverage-summary.json"));

function collectPw(suite: PwSuite, file: string, parents: string[], out: TestCase[]): void {
  for (const spec of suite.specs ?? []) {
    out.push({ level: "E2E", file: `tests/e2e/${file}`, suite: parents.join(" › "), title: spec.title, passed: spec.ok });
  }
  for (const child of suite.suites ?? []) collectPw(child, file, [...parents, child.title], out);
}

export const tests: TestCase[] = (() => {
  const out: TestCase[] = [];
  for (const file of vitest?.testResults ?? []) {
    const relative = path.relative(ROOT, file.name).replace(/\\/g, "/");
    const level = relative.includes("/integration/") ? "Integration" : "Unit";
    for (const a of file.assertionResults) {
      out.push({ level, file: relative, suite: a.ancestorTitles.join(" › "), title: a.title, passed: a.status === "passed" });
    }
  }
  for (const suite of playwright?.suites ?? []) collectPw(suite, suite.file, [], out);
  return out;
})();

export const testTotals = {
  unit: tests.filter((t) => t.level === "Unit"),
  integration: tests.filter((t) => t.level === "Integration"),
  e2e: tests.filter((t) => t.level === "E2E"),
  all: tests,
  passed: tests.filter((t) => t.passed).length,
  failed: tests.filter((t) => !t.passed).length,
  files: new Set(tests.map((t) => t.file)).size,
  vitestRun: vitest ? new Date(vitest.startTime).toISOString().slice(0, 16).replace("T", " ") + " UTC" : "not run",
  e2eRun: playwright ? playwright.stats.startTime.slice(0, 16).replace("T", " ") + " UTC" : "not run",
};

export const coveragePct = (key: keyof Coverage["total"]) => (coverage ? coverage.total[key].pct : 0);
export const axeSeriousCritical = axe.reduce((n, a) => n + a.serious + a.critical, 0);
export const axeTotal = axe.reduce((n, a) => n + a.violations, 0);

/** Tests whose suite or title mention a requirement ID (e.g. "FR-04"). */
export function testsFor(id: string): TestCase[] {
  const pattern = new RegExp(`\\b${id}\\b`);
  return tests.filter((t) => pattern.test(t.suite) || pattern.test(t.title));
}

// ---------------------------------------------------------------- requirements

export const FUNCTIONAL = [
  ["FR-01", "Must", "Users log in with email and password. Each user has exactly one role (HR, IT, SECURITY_ADMIN) that determines what they can see and do."],
  ["FR-02", "Must", "SECURITY_ADMIN can create, edit and deactivate systems (e.g. Email, VPN, GitHub, Jira, CRM, Slack). Each system is MANUAL or AUTOMATED_GITHUB."],
  ["FR-03", "Must", "SECURITY_ADMIN can create and edit role templates (e.g. Developer, Sales, Support, Intern) that define which systems a job role needs."],
  ["FR-04", "Must", "HR can register a new employee (name, email, department, role template, start date, optional GitHub username). On creation, one GRANT task is generated per system in the template, due on the start date."],
  ["FR-05", "Must", "IT sees a task queue filterable by status, type (GRANT/REVOKE), system and employee, and can mark tasks DONE or FAILED with a note."],
  ["FR-06", "Must", "HR can offboard an employee (end date). One REVOKE task is generated for every system whose GRANT task is DONE."],
  ["FR-07", "Should", "For AUTOMATED_GITHUB systems, GRANT adds the employee's GitHub username as a collaborator to the configured demo repository; REVOKE removes them and cancels any pending invitation. Success completes the task automatically; failure sets FAILED with the error and allows retry."],
  ["FR-08", "Must", "A REVOKE task still PENDING or FAILED more than N days after the employee's end date is flagged as orphaned access (N configurable, default 3) and shown as a red alert on the dashboard."],
  ["FR-09", "Must", "Every state-changing action is recorded in an audit log (timestamp, actor, action, entity, details). SECURITY_ADMIN can filter it and export it as CSV."],
  ["FR-10", "Should", "A role-aware dashboard shows KPIs: active employees, employees onboarding/offboarding, pending tasks, overdue tasks, orphaned accesses."],
] as const;

export const NON_FUNCTIONAL = [
  ["NFR-01", "Security: bcrypt (cost ≥ 10); httpOnly, signed, SameSite=Lax session cookies; RBAC checked server-side on 100% of protected routes/actions; secrets only via env vars.", "Unit + E2E tests, code review"],
  ["NFR-02", "Performance: with 200 employees and ~1,500 tasks, dashboard, employee list and task queue respond in < 500 ms (p95) locally.", "scripts/perf-check.ts (stretch)"],
  ["NFR-03", "Reliability: a GitHub API failure never blocks the workflow; the task becomes FAILED and can be retried. Without a token the app runs in mock mode.", "Unit + integration tests"],
  ["NFR-04", "Quality: ≥ 80% line coverage on src/domain; CI passes on every push to main.", "Vitest coverage, GitHub Actions"],
  ["NFR-05", "Usability/accessibility: responsive (≥ 360 px); WCAG 2.1 AA basics; 0 serious/critical axe violations on key pages.", "Playwright + axe"],
  ["NFR-06", "Portability: runs with one command via Docker Compose, and with npm run dev after setup.", "Manual check, README"],
  ["NFR-07", "Auditability: audit entries cannot be edited or deleted through the application.", "Unit test, code review"],
] as const;

/** Requirement → implementing files (kept in sync with docs/traceability.md). */
export function traceabilityRows(): { id: string; files: string; tests: string }[] {
  const text = readFileSync(rel("docs/traceability.md"), "utf8");
  return text
    .split(/\r?\n/)
    .filter((l) => /^\| (FR|NFR)-\d\d/.test(l))
    .map((l) => {
      const cells = l.split("|").map((c) => c.trim());
      return { id: cells[1]!.slice(0, cells[1]!.indexOf(" ") > 0 ? cells[1]!.indexOf(" ") : undefined), files: cells[2]!, tests: cells[3]! };
    });
}

// ---------------------------------------------------------------- git history

export interface Commit {
  hash: string;
  date: string;
  subject: string;
}

export const commits: Commit[] = (() => {
  try {
    return execSync('git log --reverse --date=format-local:"%Y-%m-%d %H:%M" --format="%h|%ad|%s"', {
      cwd: ROOT,
      env: { ...process.env, TZ: "UTC" },
    })
      .toString()
      .trim()
      .split("\n")
      .map((line) => {
        const [hash, date, ...subject] = line.split("|");
        return { hash: hash!, date: `${date} UTC`, subject: subject.join("|") };
      });
  } catch {
    return [];
  }
})();

// ---------------------------------------------------------------- AI log

export interface AiLogEntry {
  heading: string;
  fields: Record<string, string>;
  raw: string;
}

export const aiLogText = readFileSync(rel("docs/ai-log.md"), "utf8");

export const aiLog: AiLogEntry[] = aiLogText
  .split(/\n## /)
  .slice(1)
  .map((block) => {
    const [heading, ...rest] = block.split("\n");
    const fields: Record<string, string> = {};
    let current = "";
    for (const line of rest) {
      const m = line.match(/^- ([^:]+):\s*(.*)$/);
      if (m) {
        current = m[1]!;
        fields[current] = m[2]!;
      } else if (current && line.trim()) {
        fields[current] += `\n${line.trim()}`;
      }
    }
    return { heading: heading!.trim(), fields, raw: block };
  });

/** Problems listed in the AI log (each sub-bullet is one defect or issue found). */
export const defects = aiLog.flatMap((entry) =>
  (entry.fields["Problems found and how they were fixed"] ?? "")
    .split("\n")
    .map((l) => l.replace(/^- /, "").trim())
    .filter((l) => l.length > 0),
);

// ---------------------------------------------------------------- source tree

function walk(dir: string, filter: (f: string) => boolean): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full, filter) : filter(full) ? [full] : [];
  });
}

const countLines = (files: string[]) => files.reduce((n, f) => n + readFileSync(f, "utf8").split("\n").length, 0);
const isCode = (f: string) => /\.(ts|tsx)$/.test(f);

export const codeStats = (() => {
  const src = walk(rel("src"), isCode);
  const domain = walk(rel("src/domain"), isCode);
  const testFiles = walk(rel("tests"), isCode);
  const scripts = walk(rel("scripts"), isCode);
  return {
    srcFiles: src.length,
    srcLines: countLines(src),
    domainFiles: domain.length,
    domainLines: countLines(domain),
    testFiles: testFiles.length,
    testLines: countLines(testFiles),
    scriptFiles: scripts.length,
    diagrams: walk(rel("docs/architecture"), (f) => f.endsWith(".mmd")).length,
    screenshots: walk(rel("docs/screenshots"), (f) => f.endsWith(".png")).length,
  };
})();

export function repoTree(): string {
  return [
    "UAX-OnBoard/",
    "├── src/",
    "│   ├── app/           Boundary: pages, layouts, server actions",
    "│   ├── components/    Boundary: sidebar, badges, forms",
    "│   ├── domain/        Control + Entity: pure business logic",
    "│   │   ├── access/  alerts/  audit/  auth/  catalog/",
    "│   │   ├── dashboard/  employees/  rbac/  settings/  tasks/",
    "│   │   └── ports.ts  types.ts",
    "│   ├── infra/         db/ (Prisma)  github/  session/",
    "│   └── lib/           validation (Zod), dates, errors",
    "├── prisma/            schema, migrations, seed",
    "├── tests/             unit, integration, e2e, screenshots, demo",
    "├── docs/              ai-log, traceability, architecture,",
    "│                      screenshots, test-results",
    "├── scripts/           reset-db, test-summary, deliverables/",
    "├── deliverables/      Word, PowerPoint, pitch script, video",
    "├── .github/workflows/ ci.yml",
    "├── Dockerfile  docker-compose.yml  docker-entrypoint.sh",
    "└── CLAUDE.md          specification for the AI coding agent",
  ].join("\n");
}

/** Reads a PNG's pixel size from its header. */
export function pngSize(file: string): { width: number; height: number } {
  const buffer = readFileSync(file);
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

export const asset = rel;

// ---------------------------------------------------------------- versions, plan, perf

/** Exact installed version of a package (read from node_modules). */
export function installedVersion(pkg: string): string {
  const file = rel("node_modules", pkg, "package.json");
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as { version: string }).version : "n/a";
}

export interface Milestone {
  id: string;
  title: string;
  planned: string;
  covers: string;
  match: RegExp;
}

export const MILESTONES: Milestone[] = [
  { id: "M1", title: "Scaffold, data model, auth, RBAC, catalog admin", planned: "Thu 17 – Fri 18 Dec", covers: "FR-01–03, NFR-01, NFR-04", match: /scaffold/i },
  { id: "M2", title: "Employee lifecycle, task queue, orphan alerts, dashboard", planned: "Fri 18 – Sat 19 Dec", covers: "FR-04–06, FR-08, FR-10", match: /employee lifecycle/i },
  { id: "M3", title: "GitHub connector, retry, audit log, CSV export", planned: "Sat 19 Dec", covers: "FR-07, FR-09, NFR-03, NFR-07", match: /GitHub connector/i },
  { id: "M4", title: "E2E, coverage, axe, Docker, reports, diagrams, video", planned: "Sun 20 Dec (morning)", covers: "NFR-04–06", match: /E2E, accessibility/i },
  { id: "M5", title: "Word documentation package", planned: "Sun 20 Dec (afternoon)", covers: "Documentation", match: /Word documentation/i },
  { id: "M6", title: "Presentation, pitch script, consistency check", planned: "Sun 20 Dec (evening)", covers: "Presentation", match: /pitch presentation/i },
  { id: "Stretch", title: "Performance seed and perf check", planned: "If time remains", covers: "NFR-02", match: /perf(ormance)? check/i },
];

export function milestoneCommit(m: Milestone): Commit | undefined {
  return commits.find((c) => m.match.test(c.subject));
}

export interface PerfResult {
  generatedAt: string;
  employees: number;
  tasks: number;
  samples: number;
  pages: { path: string; p50: number; p95: number; max: number }[];
}

export const perf = readJson<PerfResult>(rel("docs/test-results/perf-results.json"));

export interface CiStatus {
  branch: string;
  conclusion: string;
  url: string;
  commit: string;
  date: string;
}

/** Latest CI run on main, saved by `npm run ci:status`. */
export const ci = readJson<CiStatus>(rel("docs/test-results/ci-status.json"));
export const ciGreen = ci?.conclusion === "success";

/** Sum of the "about X–Y hours" estimates recorded in the AI log. */
export const timeSaved = aiLog.reduce(
  (acc, e) => {
    const m = (e.fields["Estimated time saved vs. manual work"] ?? "").match(/(\d+)\s*[–-]\s*(\d+)\s*hours/);
    return m ? { low: acc.low + Number(m[1]), high: acc.high + Number(m[2]) } : acc;
  },
  { low: 0, high: 0 },
);
