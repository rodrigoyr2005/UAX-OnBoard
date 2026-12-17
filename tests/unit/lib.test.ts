import { describe, expect, it } from "vitest";
import { addDays, daysBetween, formatDate, formatDateTime, parseDateOnly, startOfUtcDay } from "@/lib/dates";
import { DomainError, ForbiddenError, NotFoundError, toUserMessage } from "@/lib/errors";
import { employeeSchema, isValidGithubUsername, loginSchema, thresholdSchema } from "@/lib/validation";

describe("Input validation at the boundary (Zod)", () => {
  it("validates GitHub usernames", () => {
    expect(isValidGithubUsername("octo-cat")).toBe(true);
    expect(isValidGithubUsername("-bad")).toBe(false);
    expect(isValidGithubUsername("bad--name")).toBe(false);
    expect(isValidGithubUsername("a".repeat(40))).toBe(false);
  });

  it("parses a valid employee and normalises optional fields", () => {
    const parsed = employeeSchema.parse({
      fullName: " Ana García ",
      email: "ANA@acme.example",
      department: "Engineering",
      roleTemplateId: "tpl",
      startDate: "2027-01-10",
      githubUsername: "",
    });
    expect(parsed).toMatchObject({ fullName: "Ana García", email: "ana@acme.example", githubUsername: null });
    expect(parsed.startDate.toISOString()).toBe("2027-01-10T00:00:00.000Z");
  });

  it("rejects invalid dates, emails and GitHub usernames", () => {
    const base = {
      fullName: "Ana",
      email: "ana@acme.example",
      department: "Eng",
      roleTemplateId: "t",
      startDate: "2027-01-10",
    };
    expect(employeeSchema.safeParse({ ...base, startDate: "2027-02-30" }).success).toBe(false);
    expect(employeeSchema.safeParse({ ...base, email: "nope" }).success).toBe(false);
    expect(employeeSchema.safeParse({ ...base, githubUsername: "bad name" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(thresholdSchema.safeParse({ orphanThresholdDays: "2.5" }).success).toBe(false);
  });
});

describe("Date helpers", () => {
  it("parses and formats date-only values in UTC", () => {
    expect(parseDateOnly("2026-12-21")?.toISOString()).toBe("2026-12-21T00:00:00.000Z");
    expect(parseDateOnly("21/12/2026")).toBeNull();
    expect(formatDate(new Date("2026-12-21T15:00:00Z"))).toBe("2026-12-21");
    expect(formatDate(null)).toBe("—");
    expect(formatDateTime(new Date("2026-12-21T15:04:00Z"))).toBe("2026-12-21 15:04 UTC");
    expect(formatDateTime(undefined)).toBe("—");
  });

  it("computes whole days between dates", () => {
    const day = startOfUtcDay(new Date("2026-12-17T22:00:00Z"));
    expect(daysBetween(addDays(day, -5), day)).toBe(5);
    expect(daysBetween(day, addDays(day, -1))).toBe(-1);
  });
});

describe("Errors", () => {
  it("only exposes messages of known errors", () => {
    expect(toUserMessage(new DomainError("Nice message"))).toBe("Nice message");
    expect(toUserMessage(new NotFoundError("Task"))).toBe("Task not found");
    expect(toUserMessage(new ForbiddenError())).toMatch(/permission/);
    expect(toUserMessage(new Error("SQL details"))).toBe("Something went wrong. Please try again.");
  });
});
