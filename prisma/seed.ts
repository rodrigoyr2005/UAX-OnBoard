/**
 * Demo seed data (CLAUDE.md section 11). Dates are relative to "today" so the seeded
 * orphaned access (offboarded 5 days ago with a pending VPN revoke) always shows.
 * Run on an empty database: `npm run setup` (reset + migrate + seed).
 */
import { PrismaClient, type EmployeeStatus, type TaskStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { addDays, startOfUtcDay } from "../src/lib/dates";

const prisma = new PrismaClient();
const today = startOfUtcDay(new Date());
const BCRYPT_COST = 12;
export const DEMO_PASSWORD = "Demo1234!";

const SYSTEMS = [
  { name: "Email", description: "Corporate mailbox and calendar", type: "MANUAL" },
  { name: "VPN", description: "Remote access to the internal network", type: "MANUAL" },
  { name: "Slack", description: "Team chat", type: "MANUAL" },
  { name: "Jira", description: "Project and issue tracking", type: "MANUAL" },
  { name: "CRM", description: "Customer relationship management", type: "MANUAL" },
  { name: "GitHub", description: "Source code repositories (automated)", type: "AUTOMATED_GITHUB" },
] as const;

const TEMPLATES: Record<string, { description: string; systems: string[] }> = {
  Developer: { description: "Software engineers", systems: ["Email", "VPN", "Slack", "Jira", "GitHub"] },
  Sales: { description: "Sales and account managers", systems: ["Email", "Slack", "CRM"] },
  Support: { description: "Customer support agents", systems: ["Email", "Slack", "Jira"] },
  Intern: { description: "Interns and trainees", systems: ["Email", "Slack"] },
};

interface SeedEmployee {
  fullName: string;
  email: string;
  department: string;
  template: keyof typeof TEMPLATES;
  githubUsername?: string;
  status: EmployeeStatus;
  startOffset: number;
  endOffset?: number;
  /** Status per system for GRANT tasks (default DONE). */
  grants?: Record<string, TaskStatus>;
  /** Status per system for REVOKE tasks (only for offboarding/offboarded employees, default DONE). */
  revokes?: Record<string, TaskStatus>;
  failNote?: string;
}

const EMPLOYEES: SeedEmployee[] = [
  {
    fullName: "Laura Martín",
    email: "laura.martin@acme.example",
    department: "Engineering",
    template: "Developer",
    githubUsername: "laura-martin-dev",
    status: "ACTIVE",
    startOffset: -240,
  },
  {
    fullName: "Carlos Ruiz",
    email: "carlos.ruiz@acme.example",
    department: "Sales",
    template: "Sales",
    status: "ACTIVE",
    startOffset: -180,
  },
  {
    fullName: "Elena Torres",
    email: "elena.torres@acme.example",
    department: "Customer Support",
    template: "Support",
    status: "ACTIVE",
    startOffset: -150,
  },
  {
    fullName: "Javier López",
    email: "javier.lopez@acme.example",
    department: "Engineering",
    template: "Developer",
    githubUsername: "javier-lopez-dev",
    status: "ACTIVE",
    startOffset: -90,
  },
  {
    fullName: "Marta Sánchez",
    email: "marta.sanchez@acme.example",
    department: "Engineering",
    template: "Intern",
    status: "ACTIVE",
    startOffset: -45,
  },
  {
    fullName: "Pablo Díaz",
    email: "pablo.diaz@acme.example",
    department: "Engineering",
    template: "Developer",
    githubUsername: "pablo-diaz-dev",
    status: "ONBOARDING",
    startOffset: 3,
    grants: { Email: "DONE", GitHub: "DONE", VPN: "PENDING", Slack: "PENDING", Jira: "PENDING" },
  },
  {
    fullName: "Lucía Romero",
    email: "lucia.romero@acme.example",
    department: "Sales",
    template: "Sales",
    status: "ONBOARDING",
    startOffset: -2,
    grants: { Email: "DONE", Slack: "PENDING", CRM: "FAILED" },
    failNote: "CRM licence pool exhausted; waiting for purchase",
  },
  {
    fullName: "Diego Navarro",
    email: "diego.navarro@acme.example",
    department: "Customer Support",
    template: "Support",
    status: "ONBOARDING",
    startOffset: 7,
    grants: { Email: "PENDING", Slack: "PENDING", Jira: "PENDING" },
  },
  {
    fullName: "Sofía Herrera",
    email: "sofia.herrera@acme.example",
    department: "Engineering",
    template: "Developer",
    githubUsername: "sofia-herrera-dev",
    status: "OFFBOARDING",
    startOffset: -400,
    endOffset: -5,
    revokes: { Email: "DONE", VPN: "PENDING", Slack: "DONE", Jira: "DONE", GitHub: "DONE" },
  },
  {
    fullName: "Andrés Molina",
    email: "andres.molina@acme.example",
    department: "Sales",
    template: "Sales",
    status: "OFFBOARDING",
    startOffset: -300,
    endOffset: 2,
    revokes: { Email: "PENDING", Slack: "PENDING", CRM: "PENDING" },
  },
  {
    fullName: "Isabel Castro",
    email: "isabel.castro@acme.example",
    department: "Customer Support",
    template: "Support",
    status: "OFFBOARDED",
    startOffset: -500,
    endOffset: -30,
  },
  {
    fullName: "Raúl Ortega",
    email: "raul.ortega@acme.example",
    department: "Engineering",
    template: "Intern",
    status: "OFFBOARDED",
    startOffset: -200,
    endOffset: -60,
  },
];

async function main(): Promise<void> {
  if ((await prisma.user.count()) > 0) {
    console.log("Database already contains data. Run `npm run setup` to reset and seed it again.");
    return;
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_COST);
  const hr = await prisma.user.create({
    data: { name: "Hannah Reyes (HR)", email: "hr@onboard.local", passwordHash, role: "HR" },
  });
  const it = await prisma.user.create({
    data: { name: "Ivan Torres (IT)", email: "it@onboard.local", passwordHash, role: "IT" },
  });
  await prisma.user.create({
    data: {
      name: "Alex Admin (Security)",
      email: "admin@onboard.local",
      passwordHash,
      role: "SECURITY_ADMIN",
    },
  });

  const systems = new Map<string, { id: string; automated: boolean }>();
  for (const system of SYSTEMS) {
    const created = await prisma.system.create({ data: { ...system } });
    systems.set(system.name, { id: created.id, automated: system.type === "AUTOMATED_GITHUB" });
  }

  const templates = new Map<string, string>();
  for (const [name, template] of Object.entries(TEMPLATES)) {
    const created = await prisma.roleTemplate.create({
      data: {
        name,
        description: template.description,
        systems: { connect: template.systems.map((s) => ({ id: systems.get(s)!.id })) },
      },
    });
    templates.set(name, created.id);
  }

  await prisma.setting.create({ data: { key: "orphanThresholdDays", value: "3" } });

  for (const seed of EMPLOYEES) {
    const startDate = addDays(today, seed.startOffset);
    const endDate = seed.endOffset === undefined ? null : addDays(today, seed.endOffset);
    const createdAt = addDays(startDate, -7);
    const employee = await prisma.employee.create({
      data: {
        fullName: seed.fullName,
        email: seed.email,
        department: seed.department,
        githubUsername: seed.githubUsername ?? null,
        roleTemplateId: templates.get(seed.template)!,
        status: seed.status,
        startDate,
        endDate,
        createdAt,
      },
    });
    await prisma.auditLog.create({
      data: {
        timestamp: createdAt,
        actorId: hr.id,
        action: "EMPLOYEE_CREATED",
        entityType: "Employee",
        entityId: employee.id,
        details: JSON.stringify({ fullName: seed.fullName, roleTemplate: seed.template, seeded: true }),
      },
    });

    for (const systemName of TEMPLATES[seed.template]!.systems) {
      const system = systems.get(systemName)!;
      const grantStatus = seed.grants?.[systemName] ?? "DONE";
      const grantDone = grantStatus === "DONE";
      await prisma.accessTask.create({
        data: {
          employeeId: employee.id,
          systemId: system.id,
          type: "GRANT",
          status: grantStatus,
          automated: system.automated,
          dueDate: startDate,
          createdAt,
          completedAt: grantDone ? startDate : null,
          completedById: grantDone && !system.automated ? it.id : null,
          notes: grantStatus === "FAILED" ? (seed.failNote ?? null) : null,
        },
      });

      if (endDate && grantDone) {
        const revokeStatus = seed.revokes?.[systemName] ?? "DONE";
        const revokeDone = revokeStatus === "DONE";
        await prisma.accessTask.create({
          data: {
            employeeId: employee.id,
            systemId: system.id,
            type: "REVOKE",
            status: revokeStatus,
            automated: system.automated,
            dueDate: endDate,
            createdAt: addDays(endDate, -7),
            completedAt: revokeDone ? endDate : null,
            completedById: revokeDone && !system.automated ? it.id : null,
          },
        });
      }
    }

    if (endDate) {
      await prisma.auditLog.create({
        data: {
          timestamp: addDays(endDate, -7),
          actorId: hr.id,
          action: "OFFBOARDING_STARTED",
          entityType: "Employee",
          entityId: employee.id,
          details: JSON.stringify({ fullName: seed.fullName, seeded: true }),
        },
      });
    }
  }

  console.log(
    `Seeded 3 users, ${SYSTEMS.length} systems, ${templates.size} templates, ${EMPLOYEES.length} employees.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
