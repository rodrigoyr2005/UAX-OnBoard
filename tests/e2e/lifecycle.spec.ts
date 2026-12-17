import { expect, test, type Page } from "@playwright/test";
import { login, logout, unique, USERS } from "./helpers";

async function registerEmployee(
  page: Page,
  name: string,
  template: string,
  githubUsername = "",
): Promise<string> {
  await page.goto("/employees/new");
  const form = page.getByRole("form", { name: "Register employee" });
  await form.getByLabel("Full name").fill(name);
  await form.getByLabel("Work email").fill(`${name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@acme.example`);
  await form.getByLabel("Department").fill("Engineering");
  const select = form.getByLabel("Role template");
  const value = await select
    .locator("option", { hasText: new RegExp(`^${template} \\(`) })
    .getAttribute("value");
  await select.selectOption(value!);
  if (githubUsername) await form.getByLabel(/GitHub username/).fill(githubUsername);
  await form.getByRole("button", { name: "Register and generate tasks" }).click();
  await expect(page).toHaveURL(/\/employees\/[^/]+\?created=1/);
  return page.url().split("/employees/")[1]!.split("?")[0]!;
}

test.describe("FR-04 / FR-07 HR registers a Developer", () => {
  test("creates 5 GRANT tasks and the GitHub task completes automatically", async ({ page }) => {
    await login(page, USERS.HR);
    await registerEmployee(page, `Ana García ${unique()}`, "Developer", "ana-garcia-demo");
    await expect(page.getByRole("status")).toContainText("5 grant tasks were generated");
    await expect(page.getByTestId("employee-status")).toContainText("Onboarding");
    const grantRows = page.locator('[data-testid^="task-GRANT-"]');
    await expect(grantRows).toHaveCount(5);
    await expect(page.getByTestId("task-GRANT-GitHub")).toContainText("Done");
    await expect(page.getByTestId("task-GRANT-GitHub")).toContainText("[mock] Invitation sent");
    await expect(page.getByTestId("task-GRANT-VPN")).toContainText("Pending");
  });

  test("NFR-03 a GitHub failure is shown and the task can be retried", async ({ page }) => {
    await login(page, USERS.HR);
    await registerEmployee(page, `Failing User ${unique()}`, "Developer", "will-fail-user");
    await expect(page.getByTestId("task-GRANT-GitHub")).toContainText("Failed");
    await expect(page.getByTestId("task-GRANT-GitHub")).toContainText("simulated failure");
  });

  test("FR-07 HR corrects a wrong GitHub username and the failed task is retried automatically", async ({
    page,
  }) => {
    await login(page, USERS.HR);
    await registerEmployee(page, `Typo User ${unique()}`, "Developer", "typo-fail-user");
    await expect(page.getByTestId("task-GRANT-GitHub")).toContainText("Failed");
    const form = page.getByRole("form", { name: "Change GitHub username" });
    await form.getByLabel("GitHub username").fill("typo-fixed-user");
    await form.getByRole("button", { name: "Save" }).click();
    await expect(page.getByTestId("task-GRANT-GitHub")).toContainText("Done");
    await expect(page.getByTestId("task-GRANT-GitHub")).toContainText("@typo-fixed-user");
    // Access has now been granted to that account, so the username is locked.
    await expect(page.getByRole("form", { name: "Change GitHub username" })).toHaveCount(0);
    await expect(page.getByTestId("github-username")).toHaveText("typo-fixed-user");
  });

  test("shows validation errors", async ({ page }) => {
    await login(page, USERS.HR);
    await page.goto("/employees/new");
    const form = page.getByRole("form", { name: "Register employee" });
    await form.getByLabel("Full name").fill("Bad GitHub");
    await form.getByLabel("Work email").fill(`bad.${unique()}@acme.example`);
    await form.getByLabel("Department").fill("Engineering");
    await form.getByLabel("Role template").selectOption({ index: 1 });
    await form.getByLabel(/GitHub username/).fill("not a valid name");
    await form.getByRole("button", { name: "Register and generate tasks" }).click();
    await expect(form.getByRole("alert")).toHaveText("Enter a valid GitHub username");
  });
});

test.describe("FR-05 / FR-06 IT completes tasks and HR offboards", () => {
  test("IT completes the remaining tasks → ACTIVE; HR offboards → REVOKE tasks; IT revokes → OFFBOARDED", async ({
    page,
  }) => {
    const name = `Bruno Vidal ${unique()}`;
    await login(page, USERS.HR);
    const employeeId = await registerEmployee(page, name, "Developer", "bruno-vidal-demo");
    await logout(page);

    // IT works the queue filtered by employee (FR-05).
    await login(page, USERS.IT);
    await page.goto(`/tasks?status=OPEN&employeeId=${employeeId}`);
    await expect(page.getByTestId("task-row")).toHaveCount(4);
    await page.getByLabel(`Note for grant VPN for ${name}`).fill("VPN profile not available yet");
    await page.getByRole("button", { name: `Mark failed: grant VPN for ${name}` }).click();
    await expect(page.getByText("Task marked as failed")).toBeVisible();
    for (const system of ["VPN", "Email", "Slack", "Jira"]) {
      await page.getByRole("button", { name: `Mark done: grant ${system} for ${name}` }).click();
      await expect(page.getByRole("button", { name: `Mark done: grant ${system} for ${name}` })).toHaveCount(
        0,
      );
    }
    await expect(page.getByTestId("task-row")).toHaveCount(0);
    await logout(page);

    await login(page, USERS.HR);
    await page.goto(`/employees/${employeeId}`);
    await expect(page.getByTestId("employee-status")).toContainText("Active");

    // HR offboards (FR-06).
    await page.getByRole("button", { name: "Start offboarding" }).click();
    await expect(page.getByText(/Offboarding started for .*: 5 revoke tasks generated/)).toBeVisible();
    await expect(page.getByTestId("employee-status")).toContainText("Offboarding");
    await expect(page.locator('[data-testid^="task-REVOKE-"]')).toHaveCount(5);
    await expect(page.getByTestId("task-REVOKE-GitHub")).toContainText("Done");
    await logout(page);

    await login(page, USERS.IT);
    await page.goto(`/tasks?status=OPEN&type=REVOKE&employeeId=${employeeId}`);
    for (const system of ["Email", "VPN", "Slack", "Jira"]) {
      await page.getByRole("button", { name: `Mark done: revoke ${system} for ${name}` }).click();
      await expect(page.getByRole("button", { name: `Mark done: revoke ${system} for ${name}` })).toHaveCount(
        0,
      );
    }
    await logout(page);

    await login(page, USERS.HR);
    await page.goto(`/employees/${employeeId}`);
    await expect(page.getByTestId("employee-status")).toContainText("Offboarded");
  });
});

test.describe("FR-08 / FR-10 dashboard", () => {
  test("admin sees the seeded orphaned access as a red alert and all KPIs", async ({ page }) => {
    await login(page, USERS.ADMIN);
    const alert = page.getByTestId("orphan-alert");
    await expect(alert).toBeVisible();
    await expect(alert).toContainText("Sofía Herrera");
    await expect(alert).toContainText("VPN");
    await expect(page.getByTestId("kpi-orphanedAccesses")).not.toHaveText("0");
    await expect(page.getByTestId("kpi-activeEmployees")).toBeVisible();
    await expect(page.getByTestId("kpi-pendingTasks")).toBeVisible();
    // The employee page flags the same task as orphaned access.
    await alert.getByRole("link", { name: "Sofía Herrera" }).click();
    await expect(page.getByTestId("task-REVOKE-VPN")).toContainText("Orphaned access");
  });

  test("HR sees employee KPIs but no orphan alert; IT sees task KPIs", async ({ page }) => {
    await login(page, USERS.HR);
    await expect(page.getByTestId("kpi-activeEmployees")).toBeVisible();
    await expect(page.getByTestId("kpi-pendingTasks")).toHaveCount(0);
    await expect(page.getByTestId("orphan-alert")).toHaveCount(0);
    await logout(page);
    await login(page, USERS.IT);
    await expect(page.getByTestId("kpi-overdueTasks")).toBeVisible();
    await expect(page.getByTestId("kpi-activeEmployees")).toHaveCount(0);
  });

  test("changing the threshold N updates the alert (FR-08 setting)", async ({ page }) => {
    await login(page, USERS.ADMIN);
    await page.goto("/admin/settings");
    await page.getByLabel("Threshold N (days)").fill("10");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Orphaned access threshold set to 10 days")).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByTestId("orphan-alert")).toHaveCount(0);
    await page.goto("/admin/settings");
    await page.getByLabel("Threshold N (days)").fill("3");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Orphaned access threshold set to 3 days")).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByTestId("orphan-alert")).toBeVisible();
  });
});
