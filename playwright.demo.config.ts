import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

/** Records the backup demo video (CLAUDE.md section 17) in mock mode. */
export default defineConfig({
  ...base,
  testDir: "tests/demo",
  timeout: 240_000,
  reporter: [["list"]],
  use: {
    ...base.use,
    viewport: { width: 1280, height: 720 },
    video: { mode: "on", size: { width: 1280, height: 720 } },
    launchOptions: { slowMo: 450 },
  },
  projects: undefined,
});
