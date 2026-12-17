import { describe, expect, it } from "vitest";
import {
  DEFAULT_ORPHAN_THRESHOLD_DAYS,
  daysOverdue,
  findOrphanedAccess,
  isOrphaned,
  parseThreshold,
} from "@/domain/alerts/orphans";
import { kpiCardsFor } from "@/domain/dashboard/kpis";
import { getOrphanThreshold, updateOrphanThreshold } from "@/domain/settings/settings-service";
import { addDays } from "@/lib/dates";
import { createDeps, NOW } from "../helpers/memory-store";

const revoke = (status: "PENDING" | "DONE" | "FAILED") => ({ id: status, type: "REVOKE" as const, status });

describe("FR-08 orphaned access detection", () => {
  it("flags a PENDING revoke more than N days after the end date (seed case: 5 days, N = 3)", () => {
    expect(isOrphaned({ task: revoke("PENDING"), employeeEndDate: addDays(NOW, -5) }, 3, NOW)).toBe(true);
  });

  it("also flags FAILED revokes, but never DONE ones", () => {
    expect(isOrphaned({ task: revoke("FAILED"), employeeEndDate: addDays(NOW, -4) }, 3, NOW)).toBe(true);
    expect(isOrphaned({ task: revoke("DONE"), employeeEndDate: addDays(NOW, -30) }, 3, NOW)).toBe(false);
  });

  it("does not flag revokes within the threshold (exactly N days is not more than N)", () => {
    expect(isOrphaned({ task: revoke("PENDING"), employeeEndDate: addDays(NOW, -3) }, 3, NOW)).toBe(false);
    expect(isOrphaned({ task: revoke("PENDING"), employeeEndDate: addDays(NOW, 2) }, 3, NOW)).toBe(false);
  });

  it("ignores GRANT tasks and employees without end date", () => {
    expect(
      isOrphaned(
        { task: { id: "g", type: "GRANT", status: "PENDING" }, employeeEndDate: addDays(NOW, -9) },
        3,
        NOW,
      ),
    ).toBe(false);
    expect(isOrphaned({ task: revoke("PENDING"), employeeEndDate: null }, 3, NOW)).toBe(false);
  });

  it("filters a list of candidates and reports the age", () => {
    const candidates = [
      { task: revoke("PENDING"), employeeEndDate: addDays(NOW, -10) },
      { task: revoke("FAILED"), employeeEndDate: addDays(NOW, -1) },
    ];
    expect(findOrphanedAccess(candidates, 3, NOW)).toHaveLength(1);
    expect(daysOverdue(addDays(NOW, -10), NOW)).toBe(10);
  });

  it("parses the configured threshold with a safe default of 3", () => {
    expect(DEFAULT_ORPHAN_THRESHOLD_DAYS).toBe(3);
    expect(parseThreshold("7")).toBe(7);
    expect(parseThreshold("0")).toBe(0);
    expect(parseThreshold(null)).toBe(3);
    expect(parseThreshold("")).toBe(3);
    expect(parseThreshold("-1")).toBe(3);
    expect(parseThreshold("abc")).toBe(3);
  });

  it("SECURITY_ADMIN changes N and the change is audited", async () => {
    const { store, deps } = createDeps();
    expect(await getOrphanThreshold(store)).toBe(3);
    await updateOrphanThreshold(deps, "admin", 5);
    expect(await getOrphanThreshold(store)).toBe(5);
    expect(store.auditData[0]).toMatchObject({ action: "SETTING_UPDATED", entityId: "orphanThresholdDays" });
    await expect(updateOrphanThreshold(deps, "admin", 1.5)).rejects.toThrow("whole number");
    await expect(updateOrphanThreshold(deps, "admin", 400)).rejects.toThrow();
  });
});

describe("FR-10 role-aware dashboard KPIs", () => {
  it("HR sees employee KPIs only", () => {
    expect(kpiCardsFor("HR").map((c) => c.key)).toEqual([
      "activeEmployees",
      "onboardingEmployees",
      "offboardingEmployees",
    ]);
  });

  it("IT sees task KPIs only", () => {
    expect(kpiCardsFor("IT").map((c) => c.key)).toEqual(["pendingTasks", "overdueTasks", "failedTasks"]);
  });

  it("SECURITY_ADMIN sees every KPI including orphaned accesses", () => {
    const keys = kpiCardsFor("SECURITY_ADMIN").map((c) => c.key);
    expect(keys).toHaveLength(7);
    expect(keys).toContain("orphanedAccesses");
  });
});
