import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

/** Creates a fresh SQLite test database (prisma/test.db) with all migrations applied. */
export default function setup(): void {
  const dbFile = path.resolve("prisma", "test.db");
  for (const suffix of ["", "-journal"]) rmSync(dbFile + suffix, { force: true });
  execSync("npx prisma migrate deploy", {
    stdio: "ignore",
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
  });
}
