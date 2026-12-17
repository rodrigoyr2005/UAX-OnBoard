/**
 * Recreates the local SQLite database: deletes the file, applies the migrations and runs the seed.
 * Works the same on Windows (PowerShell) and Linux. Usage: `npm run setup`.
 * Only SQLite file URLs are accepted, so this can never touch a remote database.
 */
import { execSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

function loadDotEnv(): void {
  const file = path.resolve(".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (match && process.env[match[1]!] === undefined) process.env[match[1]!] = match[2];
  }
}

loadDotEnv();
const url = process.env.DATABASE_URL ?? "";
if (!url.startsWith("file:")) {
  console.error(`DATABASE_URL must be a SQLite file URL (got "${url}").`);
  process.exit(1);
}

const dbFile = path.resolve("prisma", url.slice("file:".length));
for (const suffix of ["", "-journal", "-wal", "-shm"]) rmSync(dbFile + suffix, { force: true });
console.log(`Recreating ${path.relative(process.cwd(), dbFile)}`);

const run = (command: string) => execSync(command, { stdio: "inherit", env: process.env });
run("npx prisma migrate deploy");
if (!process.argv.includes("--no-seed")) run("npx prisma db seed");
