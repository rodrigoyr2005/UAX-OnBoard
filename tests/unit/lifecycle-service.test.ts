import { describe, expect, it } from "vitest";
import {
  offboardEmployee,
  onboardEmployee,
  updateGithubUsername,
} from "@/domain/employees/lifecycle-service";
import { completeTask } from "@/domain/tasks/task-service";
import { createDeps, seedCatalog } from "../helpers/memory-store";

const start = new Date("2027-01-10T00:00:00.000Z");
const end = new Date("2027-06-30T00:00:00.000Z");

function ana(templateId: string, githubUsername: string | null = "ana-garcia") {
  return {
    fullName: "Ana García",
    email: "ana@acme.example",
    department: "Engineering",
    roleTemplateId: templateId,
    githubUsername,
    startDate: start,
  };
}

describe("FR-04 onboarding generates grant tasks", () => {
  it("creates the employee in ONBOARDING with one GRANT task per template system", async () => {
    const { store, deps } = createDeps();
    const { developer } = await seedCatalog(store);
    const { employee, tasks } = await onboardEmployee(deps, "hr", ana(developer.id));
    expect(employee.status).toBe("ONBOARDING");
    expect(tasks).toHaveLength(4);
    expect(tasks.every((t) => t.type === "GRANT" && t.dueDate.getTime() === start.getTime())).toBe(true);
    expect(store.auditData[0]).toMatchObject({
      action: "EMPLOYEE_CREATED",
      actorId: "hr",
      entityType: "Employee",
    });
  });

  it("FR-07 completes the GitHub task automatically through the connector", async () => {
    const { store, deps, connector } = createDeps();
    const { developer } = await seedCatalog(store);
    const { tasks } = await onboardEmployee(deps, "hr", ana(developer.id));
    expect(connector.calls).toEqual([{ op: "grant", username: "ana-garcia" }]);
    const github = tasks.find((t) => t.automated)!;
    expect(github.status).toBe("DONE");
    expect(github.completedById).toBeNull();
    expect(store.actions()).toContain("TASK_AUTOMATION_SUCCEEDED");
  });

  it("skips inactive systems of the template", async () => {
    const { store, deps } = createDeps();
    const { developer, vpn } = await seedCatalog(store);
    vpn.active = false;
    const { tasks } = await onboardEmployee(deps, "hr", ana(developer.id));
    expect(tasks.map((t) => t.systemId)).not.toContain(vpn.id);
  });

  it("an empty template makes the employee ACTIVE straight away", async () => {
    const { store, deps } = createDeps();
    const empty = await store.templates.create({ name: "Visitor", description: "", systemIds: [] });
    const { employee } = await onboardEmployee(deps, "hr", ana(empty.id, null));
    expect(employee.status).toBe("ACTIVE");
  });

  it("rejects duplicated emails and unknown templates", async () => {
    const { store, deps } = createDeps();
    const { developer } = await seedCatalog(store);
    await onboardEmployee(deps, "hr", ana(developer.id));
    await expect(onboardEmployee(deps, "hr", ana(developer.id))).rejects.toThrow("already exists");
    await expect(onboardEmployee(deps, "hr", { ...ana("missing"), email: "x@acme.example" })).rejects.toThrow(
      "Role template not found",
    );
  });

  it("FR-05 completing every manual task makes the employee ACTIVE", async () => {
    const { store, deps } = createDeps();
    const { developer } = await seedCatalog(store);
    const { employee, tasks } = await onboardEmployee(deps, "hr", ana(developer.id));
    for (const task of tasks.filter((t) => t.status !== "DONE")) await completeTask(deps, "it", task.id);
    expect((await store.employees.findById(employee.id))?.status).toBe("ACTIVE");
    expect(store.actions()).toContain("EMPLOYEE_STATUS_CHANGED");
  });
});

describe("FR-06 offboarding generates revoke tasks", () => {
  async function activeEmployee() {
    const ctx = createDeps();
    const { developer } = await seedCatalog(ctx.store);
    const { employee, tasks } = await onboardEmployee(ctx.deps, "hr", ana(developer.id));
    for (const task of tasks.filter((t) => t.status !== "DONE")) await completeTask(ctx.deps, "it", task.id);
    return { ...ctx, employee };
  }

  it("moves the employee to OFFBOARDING and creates one REVOKE per granted system", async () => {
    const { deps, employee, connector } = await activeEmployee();
    const { employee: updated, tasks } = await offboardEmployee(deps, "hr", employee.id, end);
    const revokes = tasks.filter((t) => t.type === "REVOKE");
    expect(updated.status).toBe("OFFBOARDING");
    expect(updated.endDate).toEqual(end);
    expect(revokes).toHaveLength(4);
    expect(revokes.every((t) => t.dueDate === end)).toBe(true);
    expect(revokes.find((t) => t.automated)?.status).toBe("DONE");
    expect(connector.calls.at(-1)).toEqual({ op: "revoke", username: "ana-garcia" });
  });

  it("becomes OFFBOARDED when every revoke is done", async () => {
    const { store, deps, employee } = await activeEmployee();
    const { tasks } = await offboardEmployee(deps, "hr", employee.id, end);
    for (const task of tasks.filter((t) => t.type === "REVOKE" && t.status !== "DONE"))
      await completeTask(deps, "it", task.id);
    expect((await store.employees.findById(employee.id))?.status).toBe("OFFBOARDED");
  });

  it("cancels grant tasks that were never completed and only revokes granted systems", async () => {
    const { store, deps } = createDeps();
    const { developer } = await seedCatalog(store);
    const { employee } = await onboardEmployee(deps, "hr", ana(developer.id));
    const { tasks } = await offboardEmployee(deps, "hr", employee.id, end);
    expect(tasks.filter((t) => t.type === "GRANT")).toHaveLength(1);
    expect(tasks.filter((t) => t.type === "REVOKE")).toHaveLength(1);
    expect(store.actions()).toContain("GRANT_TASKS_CANCELLED");
  });

  it("goes straight to OFFBOARDED when nothing was granted", async () => {
    const { store, deps } = createDeps();
    const { developer } = await seedCatalog(store);
    const { employee } = await onboardEmployee(deps, "hr", ana(developer.id, null));
    const result = await offboardEmployee(deps, "hr", employee.id, end);
    expect(result.employee.status).toBe("OFFBOARDED");
  });

  it("rejects offboarding twice, unknown employees and end dates before the start date", async () => {
    const { deps, employee } = await activeEmployee();
    await expect(offboardEmployee(deps, "hr", employee.id, new Date("2026-01-01T00:00:00Z"))).rejects.toThrow(
      "before the start date",
    );
    await offboardEmployee(deps, "hr", employee.id, end);
    await expect(offboardEmployee(deps, "hr", employee.id, end)).rejects.toThrow("already been started");
    await expect(offboardEmployee(deps, "hr", "missing", end)).rejects.toThrow("Employee not found");
  });
});

describe("FR-07 correcting the GitHub username retries the automated task", () => {
  it("a missing username fails the GitHub task; adding it retries and completes the task", async () => {
    const { store, deps, connector } = createDeps();
    const { developer } = await seedCatalog(store);
    const created = await onboardEmployee(deps, "hr", ana(developer.id, null));
    const github = created.tasks.find((t) => t.automated)!;
    expect(github).toMatchObject({ status: "FAILED", lastError: "The employee has no GitHub username" });
    expect(connector.calls).toEqual([]);

    const { employee, tasks } = await updateGithubUsername(deps, "hr", created.employee.id, "ana-garcia");
    expect(employee.githubUsername).toBe("ana-garcia");
    expect(connector.calls).toEqual([{ op: "grant", username: "ana-garcia" }]);
    expect(tasks.find((t) => t.automated)).toMatchObject({ status: "DONE", lastError: null });
    const audit = store.auditData.find((e) => e.action === "EMPLOYEE_UPDATED")!;
    expect(audit.actorId).toBe("hr");
    expect(JSON.parse(audit.details)).toEqual({ field: "githubUsername", from: null, to: "ana-garcia" });
  });

  it("a wrong username can be replaced while the GitHub task is still failed", async () => {
    const { store, deps, connector } = createDeps();
    const { developer } = await seedCatalog(store);
    connector.result = { ok: false, error: "GitHub user 'ana-typo' was not found." };
    const created = await onboardEmployee(deps, "hr", ana(developer.id, "ana-typo"));
    connector.result = { ok: true, message: "ok" };
    const { tasks } = await updateGithubUsername(deps, "hr", created.employee.id, "ana-garcia");
    expect(connector.calls.at(-1)).toEqual({ op: "grant", username: "ana-garcia" });
    expect(tasks.find((t) => t.automated)!.status).toBe("DONE");
  });

  it("locks the username once GitHub access has been processed for it", async () => {
    const { store, deps } = createDeps();
    const { developer } = await seedCatalog(store);
    const { employee } = await onboardEmployee(deps, "hr", ana(developer.id));
    await expect(updateGithubUsername(deps, "hr", employee.id, "someone-else")).rejects.toThrow(
      "GitHub access was already processed for @ana-garcia",
    );
    expect((await store.employees.findById(employee.id))!.githubUsername).toBe("ana-garcia");
    expect(store.actions()).not.toContain("EMPLOYEE_UPDATED");
  });

  it("rejects unchanged values, unknown employees and offboarded employees", async () => {
    const { store, deps } = createDeps();
    const empty = await store.templates.create({ name: "Visitor", description: "", systemIds: [] });
    const { employee } = await onboardEmployee(deps, "hr", ana(empty.id, null));
    await expect(updateGithubUsername(deps, "hr", employee.id, null)).rejects.toThrow("has not changed");
    await expect(updateGithubUsername(deps, "hr", "missing", "ana")).rejects.toThrow("Employee not found");
    await offboardEmployee(deps, "hr", employee.id, end);
    expect((await store.employees.findById(employee.id))!.status).toBe("OFFBOARDED");
    await expect(updateGithubUsername(deps, "hr", employee.id, "ana")).rejects.toThrow(
      "already been offboarded",
    );
  });

  it("removing the username does not call the connector", async () => {
    const { store, deps, connector } = createDeps();
    const { developer } = await seedCatalog(store);
    connector.result = { ok: false, error: "not found" };
    const created = await onboardEmployee(deps, "hr", ana(developer.id, "ana-typo"));
    const calls = connector.calls.length;
    const { employee } = await updateGithubUsername(deps, "hr", created.employee.id, null);
    expect(employee.githubUsername).toBeNull();
    expect(connector.calls).toHaveLength(calls);
  });
});
