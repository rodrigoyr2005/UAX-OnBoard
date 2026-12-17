import { expect, type Page } from "@playwright/test";

export const PASSWORD = "Demo1234!";
export const USERS = {
  HR: "hr@onboard.local",
  IT: "it@onboard.local",
  ADMIN: "admin@onboard.local",
} as const;

export async function login(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

export async function logout(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
}

/** Unique suffix so tests never collide with each other or the seed data. */
export function unique(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}
