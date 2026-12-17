import { expect, test, type Page } from "@playwright/test";
import { login, USERS } from "./helpers";

const PROTECTED_PAGES = [
  "/dashboard",
  "/employees",
  "/employees/new",
  "/employees/any-id",
  "/tasks",
  "/admin/systems",
  "/admin/templates",
  "/admin/settings",
  "/admin/audit",
];

/** Where a direct request ends up: the redirect target, or the status code when there is none. */
async function landing(page: Page, path: string): Promise<string> {
  const response = await page.request.get(path, { maxRedirects: 0 });
  return response.headers()["location"] ?? String(response.status());
}

test.describe("NFR-01 server-side access control on every protected route", () => {
  test("anonymous requests to every protected page are sent to the login page", async ({ page }) => {
    for (const path of PROTECTED_PAGES) expect(await landing(page, path), path).toBe("/login");
    expect((await page.request.get("/admin/audit/export")).status()).toBe(403);
  });

  test("HR is refused the task queue and every administration page", async ({ page }) => {
    await login(page, USERS.HR);
    for (const path of ["/tasks", "/admin/systems", "/admin/templates", "/admin/settings", "/admin/audit"]) {
      expect(await landing(page, path), path).toBe("/forbidden");
    }
    for (const path of ["/dashboard", "/employees", "/employees/new"]) {
      expect(await landing(page, path), path).toBe("200");
    }
  });

  test("IT is refused the employee pages and every administration page", async ({ page }) => {
    await login(page, USERS.IT);
    for (const path of [
      "/employees",
      "/employees/new",
      "/employees/any-id",
      "/admin/systems",
      "/admin/templates",
      "/admin/settings",
      "/admin/audit",
    ]) {
      expect(await landing(page, path), path).toBe("/forbidden");
    }
    expect(await landing(page, "/tasks")).toBe("200");
    expect((await page.request.get("/admin/audit/export")).status()).toBe(403);
  });

  test("SECURITY_ADMIN can open every protected page", async ({ page }) => {
    await login(page, USERS.ADMIN);
    for (const path of PROTECTED_PAGES.filter((p) => p !== "/employees/any-id")) {
      expect(await landing(page, path), path).toBe("200");
    }
  });
});

test.describe("NFR-01 session cookie and security headers", () => {
  test("the session cookie is httpOnly and SameSite=Lax, and never readable from scripts", async ({
    page,
    context,
  }) => {
    await login(page, USERS.HR);
    const cookie = (await context.cookies()).find((c) => c.name === "onboard_session");
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" });
    expect(await page.evaluate(() => document.cookie)).not.toContain("onboard_session");
    // The cookie is encrypted: it must not expose the user id or email in clear text.
    expect(cookie!.value).not.toContain("onboard.local");
  });

  test("a tampered session cookie is rejected", async ({ page, context }) => {
    await login(page, USERS.ADMIN);
    const cookie = (await context.cookies()).find((c) => c.name === "onboard_session")!;
    await context.addCookies([{ ...cookie, value: `${cookie.value.slice(0, -6)}AAAAAA` }]);
    expect(await landing(page, "/admin/audit")).toBe("/login");
  });

  test("responses carry the baseline security headers", async ({ page }) => {
    const headers = (await page.request.get("/login")).headers();
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
});
