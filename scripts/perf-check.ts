/**
 * NFR-02 performance check (stretch): with 200 employees and ~1,500 tasks, the dashboard, the
 * employee list and the task queue must respond in < 500 ms (p95) locally.
 *
 * What it does (works in PowerShell and bash):
 *  1. recreates a separate SQLite database (prisma/perf.db) with the demo seed + `prisma/seed-perf.ts`;
 *  2. starts the production build (`next start`, run `npm run build` first) on port 3300 in mock mode;
 *  3. logs in as the security admin with Playwright and reuses the session cookie;
 *  4. requests each page 5 times to warm up, then SAMPLES times, measuring the full server response;
 *  5. writes docs/test-results/perf-results.json and prints a table.
 *
 * Usage: npm run build; npm run perf:check
 */
import { execSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const PORT = 3300;
const BASE = `http://localhost:${PORT}`;
const SAMPLES = 50;
const PAGES: [string, string][] = [
  ["/dashboard", "/dashboard"],
  ["/employees", "/employees"],
  ["/tasks", "/tasks (open tasks, default)"],
  ["/tasks?status=", "/tasks (all statuses)"],
];
const OUTPUT = path.resolve("docs/test-results/perf-results.json");

const env: NodeJS.ProcessEnv = {
  ...process.env,
  DATABASE_URL: "file:./perf.db",
  GITHUB_MODE: "mock",
  SESSION_SECRET: process.env.SESSION_SECRET ?? "perf-check-session-secret-0123456789abcdef",
  COOKIE_SECURE: "false",
};

function percentile(sorted: number[], p: number): number {
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Math.round(sorted[Math.max(0, index)]!);
}

async function waitForServer(): Promise<void> {
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`${BASE}/login`);
      if (res.ok) return;
    } catch {
      // not ready yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("The server did not start within 60 s.");
}

async function sessionCookie(): Promise<string> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`${BASE}/login`);
    await page.getByLabel("Email").fill("admin@onboard.local");
    await page.getByLabel("Password").fill("Demo1234!");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL(/\/dashboard/);
    const cookies = await page.context().cookies();
    return cookies.map((c) => `${c.name}=${c.value}`).join("; ");
  } finally {
    await browser.close();
  }
}

async function timePage(url: string, cookie: string): Promise<number> {
  const start = performance.now();
  const res = await fetch(`${BASE}${url}`, { headers: { cookie }, redirect: "manual" });
  await res.text();
  const elapsed = performance.now() - start;
  if (res.status !== 200) throw new Error(`${url} answered HTTP ${res.status}`);
  return elapsed;
}

async function main(): Promise<void> {
  if (!existsSync(path.resolve(".next", "BUILD_ID"))) throw new Error("Run `npm run build` first.");
  execSync("npx tsx scripts/reset-db.ts", { stdio: "inherit", env });
  execSync("npx tsx prisma/seed-perf.ts", { stdio: "inherit", env });

  const nextBin = path.resolve("node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT)], { env, stdio: "ignore" });
  try {
    await waitForServer();
    const cookie = await sessionCookie();
    const results = [];
    for (const [url, label] of PAGES) {
      for (let i = 0; i < 5; i++) await timePage(url, cookie);
      const samples: number[] = [];
      for (let i = 0; i < SAMPLES; i++) samples.push(await timePage(url, cookie));
      samples.sort((a, b) => a - b);
      results.push({
        path: label,
        p50: percentile(samples, 50),
        p95: percentile(samples, 95),
        max: Math.round(samples.at(-1)!),
      });
    }

    const { PrismaClient } = await import("@prisma/client");
    const prisma = new PrismaClient({ datasourceUrl: `file:${path.resolve("prisma", "perf.db")}` });
    const [employees, tasks] = await Promise.all([prisma.employee.count(), prisma.accessTask.count()]);
    await prisma.$disconnect();

    const report = {
      generatedAt: new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
      employees,
      tasks,
      samples: SAMPLES,
      pages: results,
    };
    mkdirSync(path.dirname(OUTPUT), { recursive: true });
    writeFileSync(OUTPUT, `${JSON.stringify(report, null, 2)}\n`);
    console.log(
      `\nNFR-02 — ${employees} employees, ${tasks} tasks, ${SAMPLES} requests per page (target p95 < 500 ms)`,
    );
    for (const r of results) {
      console.log(
        `${r.path.padEnd(30)} p50 ${String(r.p50).padStart(4)} ms   p95 ${String(r.p95).padStart(4)} ms   max ${String(r.max).padStart(4)} ms   ${r.p95 < 500 ? "PASS" : "FAIL"}`,
      );
    }
    if (results.some((r) => r.p95 >= 500)) process.exitCode = 1;
  } finally {
    server.kill();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
