import { describe, expect, it } from "vitest";
import { generateGrantTasks, generateRevokeTasks, openGrantTasks } from "@/domain/tasks/generation";
import type { SystemRecord, TaskRecord } from "@/domain/types";

const start = new Date("2027-01-10T00:00:00.000Z");
const end = new Date("2027-06-30T00:00:00.000Z");

const systems: SystemRecord[] = [
  { id: "email", name: "Email", description: "", type: "MANUAL", active: true },
  { id: "vpn", name: "VPN", description: "", type: "MANUAL", active: true },
  { id: "gh", name: "GitHub", description: "", type: "AUTOMATED_GITHUB", active: true },
  { id: "old", name: "Legacy", description: "", type: "MANUAL", active: false },
];

function task(overrides: Partial<TaskRecord>): TaskRecord {
  return {
    id: "t",
    employeeId: "e1",
    systemId: "email",
    type: "GRANT",
    status: "PENDING",
    automated: false,
    dueDate: start,
    completedAt: null,
    completedById: null,
    notes: null,
    lastError: null,
    createdAt: start,
    ...overrides,
  };
}

describe("FR-04 onboarding generates grant tasks", () => {
  it("creates one GRANT task per active system, due on the start date", () => {
    const tasks = generateGrantTasks("e1", systems, start);
    expect(tasks).toHaveLength(3);
    expect(tasks.every((t) => t.type === "GRANT" && t.dueDate === start && t.employeeId === "e1")).toBe(true);
    expect(tasks.map((t) => t.systemId)).toEqual(["email", "vpn", "gh"]);
  });

  it("marks GitHub (AUTOMATED_GITHUB) tasks as automated", () => {
    const tasks = generateGrantTasks("e1", systems, start);
    expect(tasks.find((t) => t.systemId === "gh")?.automated).toBe(true);
    expect(tasks.find((t) => t.systemId === "email")?.automated).toBe(false);
  });

  it("generates nothing for an empty template", () => {
    expect(generateGrantTasks("e1", [], start)).toEqual([]);
  });
});

describe("FR-06 offboarding generates revoke tasks", () => {
  it("creates one REVOKE task only for systems whose GRANT is DONE, due on the end date", () => {
    const tasks = [
      task({ id: "1", systemId: "email", status: "DONE" }),
      task({ id: "2", systemId: "vpn", status: "PENDING" }),
      task({ id: "3", systemId: "gh", status: "DONE", automated: true }),
      task({ id: "4", systemId: "slack", status: "FAILED" }),
    ];
    const revokes = generateRevokeTasks("e1", tasks, end);
    expect(revokes.map((t) => t.systemId)).toEqual(["email", "gh"]);
    expect(revokes.every((t) => t.type === "REVOKE" && t.dueDate === end)).toBe(true);
    expect(revokes.find((t) => t.systemId === "gh")?.automated).toBe(true);
  });

  it("ignores existing REVOKE tasks and duplicates per system", () => {
    const tasks = [
      task({ id: "1", systemId: "email", status: "DONE" }),
      task({ id: "2", systemId: "email", status: "DONE" }),
      task({ id: "3", systemId: "vpn", type: "REVOKE", status: "DONE" }),
    ];
    expect(generateRevokeTasks("e1", tasks, end)).toHaveLength(1);
  });

  it("identifies grant tasks that were never completed", () => {
    const tasks = [
      task({ id: "1", status: "DONE" }),
      task({ id: "2", status: "PENDING" }),
      task({ id: "3", status: "FAILED" }),
    ];
    expect(openGrantTasks(tasks).map((t) => t.id)).toEqual(["2", "3"]);
  });
});
