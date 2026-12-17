import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
export const E2E_ENV = {
  DATABASE_URL: "file:./e2e.db",
  GITHUB_MODE: "mock",
  GITHUB_TOKEN: "",
  SESSION_SECRET: process.env.SESSION_SECRET ?? "e2e-secret-0123456789-abcdefghijklmnopq",
  COOKIE_SECURE: "false",
  PORT: String(PORT),
};

/**
 * E2E suite in mock mode. The web server recreates and seeds prisma/e2e.db, then serves the
 * production build (run `npm run build` first).
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    ["json", { outputFile: "docs/test-results/playwright-results.json" }],
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run db:reset && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: E2E_ENV,
    stdout: "ignore",
  },
});
