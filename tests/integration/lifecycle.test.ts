import { afterAll, describe, expect, it } from "vitest";
import { offboardEmployee, onboardEmployee } from "@/domain/employees/lifecycle-service";
import { completeTask, retryTask } from "@/domain/tasks/task-service";
import { integrationDeps, prisma, seedCatalog } from "./helpers";

afterAll(() => prisma.$disconnect());

const start = new Date("2027-01-10T00:00:00.000Z");

describe("FR-04 / FR-05 / FR-06 / FR-07 onboarding and offboarding with SQLite and the mock connector", () => {
  it("runs the whole lifecycle: ONBOARDING → ACTIVE → OFFBOARDING → OFFBOARDED", async () => {
    const { s, it: itUser, hr, template } = await seedCatalog();
    const deps = integrationDeps();

    const onboarded = await onboardEmployee(deps, hr.id, {
      fullName: "Ana García",
      email: `ana-${s}@acme.test`,
      department: "Engineering",
      roleTemplateId: template.id,
      githubUsername: "ana-garcia",
      startDate: start,
    });
    expect(onboarded.employee.status).toBe("ONBOARDING");
    expect(onboarded.tasks).toHaveLength(3);
    expect(onboarded.tasks.find((t) => t.automated)?.status).toBe("DONE");

    for (const task of onboarded.tasks.filter((t) => t.status !== "DONE")) {
      await completeTask(deps, itUser.id, task.id, "done");
    }
    const active = await prisma.employee.findUniqueOrThrow({ where: { id: onboarded.employee.id } });
    expect(active.status).toBe("ACTIVE");

    const offboarded = await offboardEmployee(deps, hr.id, active.id, new Date("2027-06-30T00:00:00Z"));
    const revokes = offboarded.tasks.filter((t) => t.type === "REVOKE");
    expect(offboarded.employee.status).toBe("OFFBOARDING");
    expect(revokes).toHaveLength(3);
    for (const task of revokes.filter((t) => t.status !== "DONE"))
      await completeTask(deps, itUser.id, task.id);

    const final = await prisma.employee.findUniqueOrThrow({ where: { id: active.id } });
    expect(final.status).toBe("OFFBOARDED");

    const actions = (await prisma.auditLog.findMany({ where: { entityId: active.id } })).map((a) => a.action);
    expect(actions).toEqual(
      expect.arrayContaining(["EMPLOYEE_CREATED", "OFFBOARDING_STARTED", "EMPLOYEE_STATUS_CHANGED"]),
    );
  });

  it("NFR-03 a mock GitHub failure leaves the task FAILED and retry keeps the workflow going", async () => {
    const { s, it: itUser, hr, template } = await seedCatalog();
    const deps = integrationDeps();
    const { employee, tasks } = await onboardEmployee(deps, hr.id, {
      fullName: "Fail Case",
      email: `fail-${s}@acme.test`,
      department: "Engineering",
      roleTemplateId: template.id,
      githubUsername: "please-fail",
      startDate: start,
    });
    const github = tasks.find((t) => t.automated)!;
    expect(github.status).toBe("FAILED");
    expect(github.lastError).toContain("simulated failure");

    // The fix: correct the username, then retry.
    await prisma.employee.update({ where: { id: employee.id }, data: { githubUsername: "fixed-user" } });
    const retried = await retryTask(deps, itUser.id, github.id);
    expect(retried.status).toBe("DONE");
  });

  it("rolls back the whole registration when a business rule fails (transaction)", async () => {
    const { s, hr, template } = await seedCatalog();
    const deps = integrationDeps();
    const input = {
      fullName: "Dup",
      email: `dup-${s}@acme.test`,
      department: "Sales",
      roleTemplateId: template.id,
      githubUsername: null,
      startDate: start,
    };
    await onboardEmployee(deps, hr.id, input);
    await expect(onboardEmployee(deps, hr.id, input)).rejects.toThrow("already exists");
    expect(await prisma.employee.count({ where: { email: input.email } })).toBe(1);
  });
});
