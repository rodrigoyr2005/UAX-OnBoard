import { afterAll, describe, expect, it } from "vitest";
import { getDashboardKpis, listOrphanedAccess, listTasks } from "@/infra/db/queries";
import { addDays, startOfUtcDay } from "@/lib/dates";
import { prisma, seedCatalog } from "./helpers";

afterAll(() => prisma.$disconnect());

describe("FR-08 / FR-10 dashboard queries on SQLite", () => {
  it("detects the orphaned VPN revoke 5 days after the end date and counts KPIs", async () => {
    const { s, vpn, email, template } = await seedCatalog();
    const today = startOfUtcDay(new Date());
    const endDate = addDays(today, -5);
    const employee = await prisma.employee.create({
      data: {
        fullName: `Leaver ${s}`,
        email: `leaver-${s}@acme.test`,
        department: "Eng",
        roleTemplateId: template.id,
        status: "OFFBOARDING",
        startDate: addDays(today, -400),
        endDate,
      },
    });
    const orphan = await prisma.accessTask.create({
      data: {
        employeeId: employee.id,
        systemId: vpn.id,
        type: "REVOKE",
        status: "PENDING",
        dueDate: endDate,
      },
    });
    await prisma.accessTask.create({
      data: { employeeId: employee.id, systemId: email.id, type: "REVOKE", status: "DONE", dueDate: endDate },
    });

    const { orphans, threshold } = await listOrphanedAccess();
    expect(threshold).toBe(3);
    expect(orphans.map((t) => t.id)).toContain(orphan.id);

    const kpis = await getDashboardKpis();
    expect(kpis.orphanedAccesses).toBeGreaterThanOrEqual(1);
    expect(kpis.offboardingEmployees).toBeGreaterThanOrEqual(1);
    expect(kpis.overdueTasks).toBeGreaterThanOrEqual(1);

    const queue = await listTasks({ status: "OPEN", type: "REVOKE", employeeId: employee.id });
    expect(queue.rows.map((t) => t.id)).toEqual([orphan.id]);
    expect(queue.total).toBe(1);

    // "OVERDUE" = open and past the due date (the link behind the "overdue tasks" KPI).
    const overdue = await listTasks({ status: "OVERDUE", employeeId: employee.id });
    expect(overdue.rows.map((t) => t.id)).toEqual([orphan.id]);
    const notYet = await listTasks({ status: "OVERDUE", employeeId: employee.id }, new Date("2000-01-01"));
    expect(notYet.total).toBe(0);
  });
});
