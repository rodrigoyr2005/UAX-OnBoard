/**
 * Renders every Mermaid source in docs/architecture/*.mmd to PNG (npm run diagrams).
 * Uses @mermaid-js/mermaid-cli. Set PUPPETEER_EXECUTABLE_PATH to use an existing Chrome/Chromium.
 */
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

const dir = path.resolve("docs/architecture");
const config = path.join(dir, "puppeteer-config.json");
const mmdc = path.resolve("node_modules", ".bin", process.platform === "win32" ? "mmdc.cmd" : "mmdc");

for (const file of readdirSync(dir).filter((f) => f.endsWith(".mmd"))) {
  const input = path.join(dir, file);
  const output = input.replace(/\.mmd$/, ".png");
  console.log(`Rendering ${file}`);
  execFileSync(mmdc, ["-i", input, "-o", output, "-b", "white", "-s", "2", "--size", "2400", "-p", config], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
}
