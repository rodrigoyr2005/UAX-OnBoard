import { describe, expect, it } from "vitest";
import { escapeCsvCell, toAuditCsv } from "@/domain/audit/csv";
import { AUDIT_ACTIONS, buildAuditEvent } from "@/domain/audit/events";
import { exportAuditCsv } from "@/domain/audit/export-service";
import type { AuditRepository } from "@/domain/ports";
import { createDeps, NOW } from "../helpers/memory-store";

describe("FR-09 audit events", () => {
  it("builds an event with timestamp, actor, action, entity and JSON details", () => {
    const event = buildAuditEvent(
      {
        actorId: "u1",
        action: "EMPLOYEE_CREATED",
        entityType: "Employee",
        entityId: "e1",
        details: { grantTasks: 5 },
      },
      NOW,
    );
    expect(event).toEqual({
      timestamp: NOW,
      actorId: "u1",
      action: "EMPLOYEE_CREATED",
      entityType: "Employee",
      entityId: "e1",
      details: '{"grantTasks":5}',
    });
  });

  it("uses null as actor for system actions and {} when there are no details", () => {
    const event = buildAuditEvent(
      { actorId: null, action: "TASK_AUTOMATION_SUCCEEDED", entityType: "AccessTask", entityId: "t1" },
      NOW,
    );
    expect(event.actorId).toBeNull();
    expect(event.details).toBe("{}");
  });

  it("redacts secret-looking keys so tokens never reach the log", () => {
    const event = buildAuditEvent(
      {
        actorId: null,
        action: "SETTING_UPDATED",
        entityType: "Setting",
        entityId: "x",
        details: { githubToken: "ghp_123", password: "x", ok: true },
      },
      NOW,
    );
    expect(JSON.parse(event.details)).toEqual({
      githubToken: "[redacted]",
      password: "[redacted]",
      ok: true,
    });
  });

  it("covers every state-changing action of the MVP", () => {
    for (const action of [
      "EMPLOYEE_CREATED",
      "OFFBOARDING_STARTED",
      "TASK_COMPLETED",
      "TASK_FAILED",
      "SYSTEM_CREATED",
      "TEMPLATE_UPDATED",
      "SETTING_UPDATED",
    ]) {
      expect(AUDIT_ACTIONS).toContain(action);
    }
  });
});

describe("FR-09 CSV export", () => {
  const row = {
    timestamp: NOW,
    actor: "Alex Admin",
    action: "TASK_FAILED",
    entityType: "AccessTask",
    entityId: "t1",
    details: '{"note":"a, \\"b\\""}',
  };

  it("writes a header and one line per entry with CRLF line endings", () => {
    const csv = toAuditCsv([row]);
    const lines = csv.trimEnd().split("\r\n");
    expect(lines[0]).toBe("timestamp,actor,action,entityType,entityId,details");
    expect(lines[1]).toBe(
      '2026-12-17T10:00:00.000Z,Alex Admin,TASK_FAILED,AccessTask,t1,"{""note"":""a, \\""b\\""""}"',
    );
  });

  it("escapes commas, quotes and new lines, and neutralises formula injection", () => {
    expect(escapeCsvCell("plain")).toBe("plain");
    expect(escapeCsvCell("a,b")).toBe('"a,b"');
    expect(escapeCsvCell("line\nbreak")).toBe('"line\nbreak"');
    expect(escapeCsvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(escapeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("records who exported the log (the export is itself audited)", async () => {
    const { store, deps } = createDeps();
    const csv = await exportAuditCsv(deps, "admin", [row, row], { action: "TASK_FAILED" });
    expect(csv.split("\r\n").filter(Boolean)).toHaveLength(3);
    expect(store.auditData[0]).toMatchObject({ action: "AUDIT_EXPORTED", actorId: "admin" });
    expect(JSON.parse(store.auditData[0]!.details)).toEqual({ action: "TASK_FAILED", rows: 2 });
  });
});

describe("NFR-07 audit entries cannot be edited or deleted through the application", () => {
  it("the audit repository port only exposes append", () => {
    const { store } = createDeps();
    const repository: AuditRepository = store.audit;
    expect(Object.keys(repository)).toEqual(["append"]);
  });
});
