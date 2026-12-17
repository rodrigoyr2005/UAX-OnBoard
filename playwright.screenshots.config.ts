import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

/** Captures every main page into docs/screenshots (run `npm run build` first). */
export default defineConfig({
  ...base,
  testDir: "tests/screenshots",
  reporter: [["list"]],
  use: { ...base.use, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
  projects: undefined,
});
