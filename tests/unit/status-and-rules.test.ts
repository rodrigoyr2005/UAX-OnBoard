import { describe, expect, it } from "vitest";
import { canStartOffboarding, computeEmployeeStatus } from "@/domain/employees/status";
import { canComplete, canFail, canRetry, isOverdue } from "@/domain/tasks/rules";

const now = new Date("2026-12-17T10:00:00.000Z");

describe("Employee status transitions (FR-04, FR-06)", () => {
  it("ONBOARDING stays while any GRANT task is open", () => {
    expect(
      computeEmployeeStatus("ONBOARDING", [
        { type: "GRANT", status: "DONE" },
        { type: "GRANT", status: "PENDING" },
      ]),
    ).toBe("ONBOARDING");
    expect(computeEmployeeStatus("ONBOARDING", [{ type: "GRANT", status: "FAILED" }])).toBe("ONBOARDING");
  });

  it("ONBOARDING → ACTIVE when every GRANT task is DONE", () => {
    expect(
      computeEmployeeStatus("ONBOARDING", [
        { type: "GRANT", status: "DONE" },
        { type: "GRANT", status: "DONE" },
      ]),
    ).toBe("ACTIVE");
  });

  it("OFFBOARDING → OFFBOARDED when every REVOKE task is DONE (GRANT tasks are ignored)", () => {
    expect(
      computeEmployeeStatus("OFFBOARDING", [
        { type: "GRANT", status: "DONE" },
        { type: "REVOKE", status: "DONE" },
      ]),
    ).toBe("OFFBOARDED");
    expect(computeEmployeeStatus("OFFBOARDING", [{ type: "REVOKE", status: "PENDING" }])).toBe("OFFBOARDING");
  });

  it("never moves ACTIVE or OFFBOARDED employees on its own", () => {
    expect(computeEmployeeStatus("ACTIVE", [{ type: "GRANT", status: "PENDING" }])).toBe("ACTIVE");
    expect(computeEmployeeStatus("OFFBOARDED", [])).toBe("OFFBOARDED");
  });

  it("allows offboarding only for onboarding or active employees", () => {
    expect(canStartOffboarding("ACTIVE")).toBe(true);
    expect(canStartOffboarding("ONBOARDING")).toBe(true);
    expect(canStartOffboarding("OFFBOARDING")).toBe(false);
    expect(canStartOffboarding("OFFBOARDED")).toBe(false);
  });
});

describe("FR-05 task completion rules", () => {
  it("open tasks (PENDING, FAILED) can be completed or failed; DONE is final", () => {
    expect(canComplete({ status: "PENDING" })).toBe(true);
    expect(canComplete({ status: "FAILED" })).toBe(true);
    expect(canComplete({ status: "DONE" })).toBe(false);
    expect(canFail({ status: "PENDING" })).toBe(true);
    expect(canFail({ status: "DONE" })).toBe(false);
  });

  it("only open automated tasks can be retried (FR-07)", () => {
    expect(canRetry({ status: "FAILED", automated: true })).toBe(true);
    expect(canRetry({ status: "FAILED", automated: false })).toBe(false);
    expect(canRetry({ status: "DONE", automated: true })).toBe(false);
  });

  it("a task is overdue when open and due before today", () => {
    expect(isOverdue({ status: "PENDING", dueDate: new Date("2026-12-16T00:00:00Z") }, now)).toBe(true);
    expect(isOverdue({ status: "PENDING", dueDate: new Date("2026-12-17T00:00:00Z") }, now)).toBe(false);
    expect(isOverdue({ status: "DONE", dueDate: new Date("2026-12-01T00:00:00Z") }, now)).toBe(false);
  });
});
