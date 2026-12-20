// One-click demo launcher (started by start-demo.cmd on Windows; `node scripts/start-demo.mjs` anywhere).
// Plain Node.js with no dependencies, so it needs no PowerShell and no execution-policy changes.
// Installs dependencies, creates .env, resets the demo data, builds once and starts the app.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const URL = "http://localhost:3000";
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));

function step(message) {
  console.log(`\n==> ${message}`);
}

function fail(message) {
  console.error(`\nERROR: ${message}`);
  process.exit(1);
}

function run(command) {
  const result = spawnSync(command, { stdio: "inherit", shell: true });
  if (result.status !== 0) fail(`"${command}" failed (see the messages above).`);
}

function openBrowser() {
  const opener =
    process.platform === "win32"
      ? ["cmd", ["/c", "start", "", URL]]
      : process.platform === "darwin"
        ? ["open", [URL]]
        : ["xdg-open", [URL]];
  try {
    spawn(opener[0], opener[1], { stdio: "ignore", detached: true })
      .on("error", () => {})
      .unref();
  } catch {
    // Not critical: the URL is printed below.
  }
}

const major = Number(process.versions.node.split(".")[0]);
if (major < 20)
  fail(
    `Node.js 20 or newer is required (found ${process.versions.node}). Install the LTS version from https://nodejs.org.`,
  );
step(`Node.js ${process.versions.node}`);

if (!existsSync("node_modules")) {
  step("Installing dependencies (first run only, a few minutes)");
  run("npm install");
}

if (!existsSync(".env")) {
  step("Creating .env with a random session secret (GitHub in mock mode)");
  const secret = randomBytes(24).toString("hex");
  const example = readFileSync(".env.example", "utf8");
  writeFileSync(".env", example.replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET="${secret}"`));
}

step("Resetting the demo data (users, systems, templates, 12 employees, orphaned access case)");
run("npm run setup");

if (!existsSync(path.join(".next", "BUILD_ID"))) {
  step("Building the application (first run only, one or two minutes)");
  run("npm run build");
}

step(`Starting OnBoard on ${URL} (close this window or press Ctrl+C to stop)`);
console.log("Demo accounts (password Demo1234!): hr@onboard.local, it@onboard.local, admin@onboard.local");
setTimeout(openBrowser, 6000);
run("npm start");
