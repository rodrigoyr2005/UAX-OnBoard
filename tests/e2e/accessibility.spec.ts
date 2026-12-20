import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import { login, USERS } from "./helpers";

interface AxeSummary {
  page: string;
  violations: number;
  serious: number;
  critical: number;
  ids: string[];
}

const results: AxeSummary[] = [];

async function audit(page: Page, name: string): Promise<void> {
  // Wait until the page has finished loading (its <title> is set) so axe never analyses a page mid-navigation.
  await page.waitForLoadState("load");
  await expect(page).toHaveTitle(/OnBoard/);
  const report = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const serious = report.violations.filter((v) => v.impact === "serious").length;
  const critical = report.violations.filter((v) => v.impact === "critical").length;
  results.push({
    page: name,
    violations: report.violations.length,
    serious,
    critical,
    ids: report.violations.map((v) => `${v.id} (${v.impact})`),
  });
  expect(
    report.violations.filter((v) => v.impact === "serious" || v.impact === "critical"),
    JSON.stringify(report.violations, null, 2),
  ).toEqual([]);
}

test.describe("NFR-05 accessibility (axe, WCAG 2.1 AA)", () => {
  test.afterAll(() => {
    mkdirSync("docs/test-results", { recursive: true });
    writeFileSync("docs/test-results/axe-results.json", JSON.stringify(results, null, 2));
  });

  test("login page has no serious or critical violations", async ({ page }) => {
    await page.goto("/login");
    await audit(page, "/login");
  });

  test("dashboard (admin, with orphan alert) has no serious or critical violations", async ({ page }) => {
    await login(page, USERS.ADMIN);
    await audit(page, "/dashboard");
  });

  test("employees list, employee detail and registration form have no serious or critical violations", async ({
    page,
  }) => {
    await login(page, USERS.HR);
    await page.goto("/employees");
    await audit(page, "/employees");
    await page.getByRole("link", { name: "Sofía Herrera" }).click();
    await page.waitForURL(/\/employees\/[^/]+$/);
    await expect(page.getByRole("heading", { level: 1, name: "Sofía Herrera" })).toBeVisible();
    await audit(page, "/employees/[id]");
    await page.goto("/employees/new");
    await audit(page, "/employees/new");
  });

  test("task queue has no serious or critical violations", async ({ page }) => {
    await login(page, USERS.IT);
    await page.goto("/tasks");
    await audit(page, "/tasks");
  });

  test("works on a 360 px wide screen without horizontal page scroll", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await login(page, USERS.HR);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await audit(page, "/dashboard (360 px)");
  });
});
