/**
 * Performance seed for NFR-02 (stretch): adds generated employees on top of the demo seed until
 * the database holds 200 employees and roughly 1,500 access tasks, in all four statuses.
 * Deterministic (fixed random seed). Usage: `npm run seed:perf` after `npm run setup`.
 */
import { PrismaClient, type EmployeeStatus, type Prisma } from "@prisma/client";
import { addDays, startOfUtcDay } from "../src/lib/dates";

const prisma = new PrismaClient();
const TARGET_EMPLOYEES = 200;
const today = startOfUtcDay(new Date());

/** Small deterministic PRNG (mulberry32) so every run produces the same data. */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = random(2026);
const pick = <T>(items: readonly T[]): T => items[Math.floor(rand() * items.length)]!;
const between = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

const FIRST = [
  "Alba",
  "Bruno",
  "Carla",
  "Diego",
  "Elena",
  "Fran",
  "Gema",
  "Hugo",
  "Irene",
  "Jorge",
  "Laura",
  "Mario",
  "Nerea",
  "Óscar",
  "Paula",
  "Raúl",
  "Sara",
  "Tomás",
  "Vera",
  "Iker",
];
const LAST = [
  "Alonso",
  "Blanco",
  "Castro",
  "Delgado",
  "Escudero",
  "Fuentes",
  "Gil",
  "Herrera",
  "Iglesias",
  "Jiménez",
  "León",
  "Molina",
  "Navarro",
  "Ortega",
  "Prieto",
  "Ramos",
  "Santos",
  "Torres",
  "Vidal",
  "Zamora",
];
const DEPARTMENTS: Record<string, string> = {
  Developer: "Engineering",
  Sales: "Sales",
  Support: "Customer Support",
  Intern: "Engineering",
};
/** Mostly developers (5 systems each), as in a software SME. */
const TEMPLATE_WEIGHTS: [string, number][] = [
  ["Developer", 0.8],
  ["Sales", 0.07],
  ["Support", 0.07],
  ["Intern", 0.06],
];
const STATUS_WEIGHTS: [EmployeeStatus, number][] = [
  ["ACTIVE", 0.25],
  ["ONBOARDING", 0.1],
  ["OFFBOARDING", 0.15],
  ["OFFBOARDED", 0.5],
];

function weighted<T>(weights: [T, number][]): T {
  let r = rand();
  for (const [value, w] of weights) {
    if ((r -= w) <= 0) return value;
  }
  return weights[weights.length - 1]![0];
}

async function main(): Promise<void> {
  const existing = await prisma.employee.count();
  if (existing >= TARGET_EMPLOYEES) {
    console.log(`Already ${existing} employees; nothing to do.`);
    return;
  }
  const templates = await prisma.roleTemplate.findMany({ include: { systems: true } });
  const it = await prisma.user.findFirstOrThrow({ where: { role: "IT" } });
  const byName = new Map(templates.map((t) => [t.name, t]));

  for (let n = existing; n < TARGET_EMPLOYEES; n++) {
    const template = byName.get(weighted(TEMPLATE_WEIGHTS));
    if (!template) throw new Error("Run the demo seed first (npm run setup).");
    const status = weighted(STATUS_WEIGHTS);
    const fullName = `${pick(FIRST)} ${pick(LAST)} ${pick(LAST)}`;
    const startOffset = status === "ONBOARDING" ? between(-3, 10) : between(-700, -30);
    const startDate = addDays(today, startOffset);
    const endDate =
      status === "OFFBOARDING"
        ? addDays(today, between(-4, 7))
        : status === "OFFBOARDED"
          ? addDays(today, between(-400, -10))
          : null;

    const tasks: Prisma.AccessTaskCreateWithoutEmployeeInput[] = [];
    template.systems.forEach((system, i) => {
      const automated = system.type === "AUTOMATED_GITHUB";
      // ONBOARDING employees keep at least one open grant; everyone else had all grants done.
      const grantDone = status !== "ONBOARDING" || (i > 0 && rand() < 0.5);
      tasks.push({
        system: { connect: { id: system.id } },
        type: "GRANT",
        status: grantDone ? "DONE" : "PENDING",
        automated,
        dueDate: startDate,
        completedAt: grantDone ? startDate : null,
        completedBy: grantDone && !automated ? { connect: { id: it.id } } : undefined,
      });
      if (endDate) {
        const revokeDone = status === "OFFBOARDED" || (i > 0 && rand() < 0.5);
        tasks.push({
          system: { connect: { id: system.id } },
          type: "REVOKE",
          status: revokeDone ? "DONE" : "PENDING",
          automated,
          dueDate: endDate,
          completedAt: revokeDone ? endDate : null,
          completedBy: revokeDone && !automated ? { connect: { id: it.id } } : undefined,
        });
      }
    });

    await prisma.employee.create({
      data: {
        fullName,
        email: `perf.${n}@example.com`,
        department: DEPARTMENTS[template.name] ?? "Operations",
        githubUsername: template.systems.some((s) => s.type === "AUTOMATED_GITHUB") ? `perf-user-${n}` : null,
        roleTemplate: { connect: { id: template.id } },
        status,
        startDate,
        endDate,
        tasks: { create: tasks },
      },
    });
  }

  const [employees, tasks] = await Promise.all([prisma.employee.count(), prisma.accessTask.count()]);
  console.log(`Performance data ready: ${employees} employees, ${tasks} access tasks.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
