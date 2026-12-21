import { expect, test, type Locator, type Page } from "@playwright/test";
import { login, logout, USERS } from "../e2e/helpers";

const DIR = "docs/screenshots";

async function shot(page: Page, name: string, fullPage = true): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `${DIR}/${name}.png`, fullPage });
}

/** Saves only the part of the page that covers the given elements (used for the demo slides of the pitch). */
async function crop(page: Page, name: string, parts: Locator[], maxHeight = 2000): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => window.scrollTo(0, 0));
  const boxes = await Promise.all(parts.map((part) => part.boundingBox()));
  const pad = 16;
  const left = Math.min(...boxes.map((b) => b!.x)) - pad;
  const top = Math.min(...boxes.map((b) => b!.y)) - pad;
  const right = Math.max(...boxes.map((b) => b!.x + b!.width)) + pad;
  const bottom = Math.min(Math.max(...boxes.map((b) => b!.y + b!.height)) + pad, top + maxHeight);
  await page.screenshot({
    path: `${DIR}/demo/${name}.png`,
    fullPage: true,
    clip: { x: Math.max(0, left), y: Math.max(0, top), width: right - left, height: bottom - top },
  });
}

const section = (page: Page, heading: RegExp) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: heading }) });

test.describe.configure({ mode: "serial" });

test("capture every main page", async ({ page }) => {
  await page.goto("/login");
  await shot(page, "01-login", false);

  await login(page, USERS.ADMIN);
  await expect(page.getByTestId("orphan-alert")).toBeVisible();
  await shot(page, "02-dashboard-admin");
  await page.goto("/admin/systems");
  await shot(page, "10-admin-systems");
  await page.goto("/admin/templates");
  await shot(page, "11-admin-templates");
  await page.goto("/admin/settings");
  await shot(page, "13-admin-settings");
  await logout(page);

  await login(page, USERS.HR);
  await shot(page, "03-dashboard-hr");
  await page.goto("/employees");
  await shot(page, "05-employees");
  await page.goto("/employees/new");
  const form = page.getByRole("form", { name: "Register employee" });
  await form.getByLabel("Full name").fill("Ana García");
  await form.getByLabel("Work email").fill("ana.garcia@acme.example");
  await form.getByLabel("Department").fill("Engineering");
  const select = form.getByLabel("Role template");
  await select.selectOption(
    (await select.locator("option", { hasText: /^Developer \(/ }).getAttribute("value"))!,
  );
  await form.getByLabel(/GitHub username/).fill("ana-garcia-dev");
  await shot(page, "06-employee-new");
  await crop(page, "1a-register-form", [form]);
  await form.getByRole("button", { name: "Register and generate tasks" }).click();
  await expect(page).toHaveURL(/created=1/);
  await shot(page, "07-employee-created");
  await crop(page, "1b-grant-tasks", [page.getByText(/^Employee registered/), section(page, /^Grant tasks/)]);
  await page.goto("/employees");
  await page.getByRole("link", { name: "Sofía Herrera" }).click();
  await shot(page, "09-employee-offboarding");
  await logout(page);

  await login(page, USERS.IT);
  await shot(page, "04-dashboard-it");
  await page.goto("/tasks");
  await shot(page, "08-task-queue", false);
  await logout(page);

  await login(page, USERS.ADMIN);
  await page.goto("/admin/audit");
  await shot(page, "12-admin-audit", false);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/dashboard");
  await shot(page, "14-mobile-dashboard", false);
});

// Runs after the test above (serial mode, same database): continues the demo flow of CLAUDE.md section 17 with
// Ana García, so the pitch can show every demo step as a screenshot (slides 8–11).
test("capture the demo flow", async ({ page }) => {
  const name = "Ana García";

  await login(page, USERS.HR);
  await page.goto("/employees");
  await page.getByRole("link", { name }).click();
  await page.waitForURL(/\/employees\/[^/?]+$/);
  const employeeId = page.url().split("/employees/")[1]!;
  await logout(page);

  await login(page, USERS.IT);
  await page.goto(`/tasks?status=OPEN&employeeId=${employeeId}`);
  await crop(page, "2a-it-queue", [page.getByRole("heading", { level: 1 }), page.locator("table")]);
  for (const system of ["Email", "VPN", "Slack", "Jira"]) {
    await page.getByRole("button", { name: `Mark done: grant ${system} for ${name}` }).click();
    await expect(page.getByRole("button", { name: `Mark done: grant ${system} for ${name}` })).toHaveCount(0);
  }
  await logout(page);

  await login(page, USERS.HR);
  await page.goto(`/employees/${employeeId}`);
  await expect(page.getByRole("heading", { name: "Grant tasks (5/5 done)" })).toBeVisible();
  await crop(page, "2b-employee-active", [
    page.getByRole("heading", { level: 1 }),
    section(page, /^Grant tasks/),
  ]);
  await page.getByRole("button", { name: "Start offboarding" }).click();
  await expect(page).toHaveURL(/offboarded=1/);
  await crop(page, "3a-offboarding-started", [
    page.getByText(/^Offboarding started/),
    page.locator("dl").first(),
  ]);
  await crop(page, "3b-revoke-tasks", [section(page, /^Revoke tasks/)]);
  await logout(page);

  await login(page, USERS.ADMIN);
  await expect(page.getByTestId("orphan-alert")).toBeVisible();
  await crop(page, "4a-orphan-alert", [page.getByTestId("orphan-alert")]);
  await page.goto("/admin/audit?entityType=AccessTask");
  await crop(page, "4b-audit-log", [page.getByRole("heading", { level: 1 }), page.locator("table")], 760);
});
