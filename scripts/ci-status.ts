/**
 * Saves the latest CI run on `main` to docs/test-results/ci-status.json, so the Word document,
 * the slides and the test summary can cite it. Needs the GitHub CLI (`gh`) logged in, because the
 * repository is private. Usage: npm run ci:status
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";

const REPO = process.env.GITHUB_REPOSITORY ?? "rodrigoyr2005/UAX-OnBoard";
const OUTPUT = path.resolve("docs/test-results/ci-status.json");

interface Run {
  id: number;
  html_url: string;
  status: string;
  conclusion: string | null;
  head_sha: string;
  created_at: string;
}

const raw = execFileSync(
  "gh",
  ["api", `repos/${REPO}/actions/workflows/ci.yml/runs?branch=main&event=push&per_page=1`],
  { encoding: "utf8", shell: process.platform === "win32" },
);
const run = (JSON.parse(raw) as { workflow_runs: Run[] }).workflow_runs[0];
if (!run) throw new Error("No CI run on main yet.");

const status = {
  branch: "main",
  conclusion: run.conclusion ?? run.status,
  url: run.html_url,
  commit: run.head_sha.slice(0, 7),
  date: `${run.created_at.slice(0, 16).replace("T", " ")} UTC`,
};
writeFileSync(OUTPUT, `${JSON.stringify(status, null, 2)}\n`);
console.log(`CI on main: ${status.conclusion} (${status.date}, commit ${status.commit}) ${status.url}`);
