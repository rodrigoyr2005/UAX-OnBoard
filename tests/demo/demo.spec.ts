import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { login, logout, USERS } from "../e2e/helpers";

/** Shows a caption at the top of the page so the video explains each step. */
async function caption(page: Page, text: string): Promise<void> {
  await page.evaluate((value) => {
    let el = document.getElementById("demo-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-caption";
      el.setAttribute("aria-hidden", "true");
      el.style.cssText =
        "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:9999;background:#0b1f3a;color:#fff;" +
        "padding:10px 18px;border-radius:8px;font:600 18px 'Segoe UI',Arial,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);border-left:6px solid #0d9488";
      document.body.appendChild(el);
    }
    el.textContent = value;
  }, text);
  await page.waitForTimeout(3500);
}

test("OnBoard demo (section 17): onboard → complete → offboard → orphan alert and audit", async ({
  page,
}) => {
  const name = "Ana García";

  // Step 1 — HR registers Ana García as Developer.
  await page.goto("/login");
  await caption(page, "Step 1 · HR registers a new Developer");
  await login(page, USERS.HR);
  await page.goto("/employees/new");
  await caption(page, "Step 1 · HR registers a new Developer");
  const form = page.getByRole("form", { name: "Register employee" });
  await form.getByLabel("Full name").fill(name);
  await form.getByLabel("Work email").fill("ana.garcia@acme.example");
  await form.getByLabel("Department").fill("Engineering");
  const select = form.getByLabel("Role template");
  await select.selectOption(
    (await select.locator("option", { hasText: /^Developer \(/ }).getAttribute("value"))!,
  );
  await form.getByLabel(/GitHub username/).fill("ana-garcia-dev");
  await form.getByRole("button", { name: "Register and generate tasks" }).click();
  await expect(page).toHaveURL(/created=1/);
  const employeeId = page.url().split("/employees/")[1]!.split("?")[0]!;
  await caption(page, "5 grant tasks generated · GitHub access granted automatically");
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(3000);
  await logout(page);

  // Step 2 — IT completes the remaining tasks.
  await login(page, USERS.IT);
  await page.goto(`/tasks?status=OPEN&employeeId=${employeeId}`);
  await caption(page, "Step 2 · IT completes the remaining access tasks");
  for (const system of ["Email", "VPN", "Slack", "Jira"]) {
    await page.getByRole("button", { name: `Mark done: grant ${system} for ${name}` }).click();
    await expect(page.getByRole("button", { name: `Mark done: grant ${system} for ${name}` })).toHaveCount(0);
  }
  await caption(page, "All grant tasks done");
  await logout(page);

  // Step 3 — HR offboards Ana.
  await login(page, USERS.HR);
  await page.goto(`/employees/${employeeId}`);
  await caption(page, "Ana is now ACTIVE · Step 3 · HR starts offboarding");
  await page.getByRole("button", { name: "Start offboarding" }).click();
  await expect(page).toHaveURL(/offboarded=1/);
  await caption(page, "5 revoke tasks generated · GitHub access removed automatically");
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(3000);
  await logout(page);

  // Step 4 — Admin sees the orphaned access alert and the audit log.
  await login(page, USERS.ADMIN);
  await expect(page.getByTestId("orphan-alert")).toBeVisible();
  await caption(page, "Step 4 · Admin sees the orphaned access alert (left 5 days ago, VPN still open)");
  await page.waitForTimeout(3000);
  await page.goto("/admin/audit");
  await caption(page, "Every action is in the audit log · export as CSV for compliance");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export CSV" }).click();
  await download;
  await caption(page, "OnBoard — every access on day one, none left behind");
  await page.waitForTimeout(3000);

  const video = page.video();
  await page.close();
  mkdirSync("deliverables", { recursive: true });
  await video?.saveAs("deliverables/demo-backup.webm");
});
