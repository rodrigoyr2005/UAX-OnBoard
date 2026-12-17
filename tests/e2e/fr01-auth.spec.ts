import { expect, test } from "@playwright/test";
import { login, logout, USERS } from "./helpers";

test.describe("FR-01 login per role and navigation", () => {
  test("redirects anonymous users to the login page", async ({ page }) => {
    await page.goto("/employees");
    await expect(page).toHaveURL(/\/login/);
  });

  test("rejects invalid credentials", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(USERS.HR);
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Invalid" })).toHaveText(
      "Invalid email or password",
    );
  });

  test("HR sees employees but not the task queue or administration", async ({ page }) => {
    await login(page, USERS.HR);
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    await expect(nav.getByRole("link", { name: "Employees" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Task queue" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Audit log" })).toHaveCount(0);
    await page.goto("/admin/systems");
    await expect(page).toHaveURL(/\/forbidden/);
    await page.goto("/tasks");
    await expect(page).toHaveURL(/\/forbidden/);
    await page.goto("/dashboard");
    await logout(page);
  });

  test("IT sees the task queue but not employees or administration", async ({ page }) => {
    await login(page, USERS.IT);
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    await expect(nav.getByRole("link", { name: "Task queue" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Employees" })).toHaveCount(0);
    await page.goto("/employees/new");
    await expect(page).toHaveURL(/\/forbidden/);
    await page.goto("/admin/audit");
    await expect(page).toHaveURL(/\/forbidden/);
  });

  test("SECURITY_ADMIN sees every section", async ({ page }) => {
    await login(page, USERS.ADMIN);
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    for (const name of [
      "Dashboard",
      "Employees",
      "Task queue",
      "Systems",
      "Role templates",
      "Audit log",
      "Settings",
    ]) {
      await expect(nav.getByRole("link", { name })).toBeVisible();
    }
    await expect(page.getByTestId("current-role")).toHaveText("Security admin");
  });

  test("the CSV export route enforces RBAC server-side", async ({ page }) => {
    await login(page, USERS.HR);
    const response = await page.request.get("/admin/audit/export");
    expect(response.status()).toBe(403);
  });
});

test.describe("FR-02 / FR-03 catalog administration", () => {
  test("admin creates, edits and deactivates a system", async ({ page }) => {
    await login(page, USERS.ADMIN);
    await page.goto("/admin/systems");
    const name = `Figma ${Date.now() % 100000}`;
    const form = page.getByRole("form", { name: "Add a system" });
    await form.getByLabel("Name").fill(name);
    await form.getByLabel("Description").fill("Design tool");
    await form.getByRole("button", { name: "Add system" }).click();
    await expect(form.getByRole("status")).toContainText(`System "${name}" created`);

    const row = page.getByRole("row", { name: new RegExp(name) });
    await row.getByText(`Edit ${name}`).click();
    await row.getByLabel("Description").fill("Collaborative design tool");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByText("Collaborative design tool").first()).toBeVisible();

    await row.getByRole("button", { name: `Deactivate ${name}` }).click();
    await expect(page.getByRole("row", { name: new RegExp(name) }).getByText("Inactive")).toBeVisible();
  });

  test("admin creates a role template with systems", async ({ page }) => {
    await login(page, USERS.ADMIN);
    await page.goto("/admin/templates");
    const name = `Designer ${Date.now() % 100000}`;
    const form = page.getByRole("form", { name: "Create a role template" });
    await form.getByLabel("Name").fill(name);
    await form.getByLabel("Email").check();
    await form.getByLabel("Slack").check();
    await form.getByRole("button", { name: "Create template" }).click();
    await expect(form.getByRole("status")).toContainText("created with 2 systems");
    await expect(page.getByTestId(`template-${name}`)).toBeVisible();
  });
});
