import { expect, test, type Page } from "@playwright/test";
import { login, logout, USERS } from "../e2e/helpers";

const DIR = "docs/screenshots";

async function shot(page: Page, name: string, fullPage = true): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `${DIR}/${name}.png`, fullPage });
}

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
  await form.getByRole("button", { name: "Register and generate tasks" }).click();
  await expect(page).toHaveURL(/created=1/);
  await shot(page, "07-employee-created");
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
