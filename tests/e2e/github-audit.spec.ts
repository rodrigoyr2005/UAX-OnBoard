import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { login, logout, unique, USERS } from "./helpers";

test.describe("FR-07 / NFR-03 GitHub automation retry from the IT queue", () => {
  test("a failed GitHub grant shows the error and can be retried without blocking other tasks", async ({
    page,
  }) => {
    const name = `Retry Case ${unique()}`;
    await login(page, USERS.HR);
    await page.goto("/employees/new");
    const form = page.getByRole("form", { name: "Register employee" });
    await form.getByLabel("Full name").fill(name);
    await form.getByLabel("Work email").fill(`retry.${unique()}@acme.example`);
    await form.getByLabel("Department").fill("Engineering");
    const select = form.getByLabel("Role template");
    await select.selectOption(
      (await select.locator("option", { hasText: /^Developer \(/ }).getAttribute("value"))!,
    );
    await form.getByLabel(/GitHub username/).fill("should-fail-demo");
    await form.getByRole("button", { name: "Register and generate tasks" }).click();
    await expect(page).toHaveURL(/created=1/);
    const employeeId = page.url().split("/employees/")[1]!.split("?")[0]!;
    await logout(page);

    await login(page, USERS.IT);
    await page.goto(`/tasks?status=FAILED&employeeId=${employeeId}`);
    const row = page.getByTestId("task-row");
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("simulated failure");
    await page.getByRole("button", { name: `Retry automation: grant GitHub for ${name}` }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Retry failed" })).toContainText(
      "simulated failure",
    );

    // The workflow is not blocked: IT can still close the other tasks.
    await page.goto(`/tasks?status=PENDING&employeeId=${employeeId}`);
    await expect(page.getByTestId("task-row")).toHaveCount(4);
  });
});

test.describe("FR-09 audit log and CSV export", () => {
  test("admin filters the audit log and exports it as CSV", async ({ page }) => {
    await login(page, USERS.ADMIN);
    await page.goto("/admin/audit");
    await expect(page.getByTestId("audit-row").first()).toBeVisible();

    await page.getByLabel("Action").selectOption("EMPLOYEE_CREATED");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await expect(page).toHaveURL(/action=EMPLOYEE_CREATED/);
    const rows = page.getByTestId("audit-row");
    await expect(rows.first()).toContainText("EMPLOYEE_CREATED");
    for (const text of await rows.allInnerTexts()) expect(text).toContain("EMPLOYEE_CREATED");

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "Export CSV" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^onboard-audit-\d{4}-\d{2}-\d{2}\.csv$/);
    const csv = readFileSync((await download.path())!, "utf8");
    const lines = csv.trim().split(/\r\n/);
    expect(lines[0]).toBe("timestamp,actor,action,entityType,entityId,details");
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.slice(1).every((line) => line.includes("EMPLOYEE_CREATED"))).toBe(true);

    // The export itself is audited.
    await page.goto("/admin/audit?action=AUDIT_EXPORTED");
    await expect(page.getByTestId("audit-row").first()).toContainText("Alex Admin");
  });

  test("system actions (automation) are recorded with the System actor", async ({ page }) => {
    await login(page, USERS.ADMIN);
    await page.goto("/admin/audit?actorId=system");
    await expect(page.getByTestId("audit-row").first()).toContainText("System");
  });
});
