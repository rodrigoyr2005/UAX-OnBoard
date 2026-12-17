import type { Prisma } from "@prisma/client";
import type {
  AuditRepository,
  EmployeeRepository,
  SettingsRepository,
  Store,
  SystemRepository,
  TaskRepository,
  TemplateRepository,
  UserRepository,
} from "@/domain/ports";
import type { SystemRecord, TemplateRecord } from "@/domain/types";

type Db = Prisma.TransactionClient;

const systemsInclude = { systems: { orderBy: { name: "asc" } } } satisfies Prisma.RoleTemplateInclude;

function toTemplate(row: Prisma.RoleTemplateGetPayload<{ include: typeof systemsInclude }>): TemplateRecord {
  return { id: row.id, name: row.name, description: row.description, systems: row.systems };
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function userRepository(db: Db): UserRepository {
  return {
    findByEmail: (email) => db.user.findUnique({ where: { email } }),
    findById: (id) => db.user.findUnique({ where: { id } }),
  };
}

export function systemRepository(db: Db): SystemRepository {
  return {
    findById: (id) => db.system.findUnique({ where: { id } }),
    async findByName(name): Promise<SystemRecord | null> {
      const all = await db.system.findMany();
      return all.find((s) => sameName(s.name, name)) ?? null;
    },
    create: (input) => db.system.create({ data: input }),
    update: (id, input) => db.system.update({ where: { id }, data: input }),
    setActive: (id, active) => db.system.update({ where: { id }, data: { active } }),
  };
}

export function templateRepository(db: Db): TemplateRepository {
  return {
    async findById(id) {
      const row = await db.roleTemplate.findUnique({ where: { id }, include: systemsInclude });
      return row ? toTemplate(row) : null;
    },
    async findByName(name) {
      const all = await db.roleTemplate.findMany({ include: systemsInclude });
      const row = all.find((t) => sameName(t.name, name));
      return row ? toTemplate(row) : null;
    },
    async create(input) {
      const row = await db.roleTemplate.create({
        data: {
          name: input.name,
          description: input.description,
          systems: { connect: input.systemIds.map((id) => ({ id })) },
        },
        include: systemsInclude,
      });
      return toTemplate(row);
    },
    async update(id, input) {
      const row = await db.roleTemplate.update({
        where: { id },
        data: {
          name: input.name,
          description: input.description,
          systems: { set: input.systemIds.map((systemId) => ({ id: systemId })) },
        },
        include: systemsInclude,
      });
      return toTemplate(row);
    },
  };
}

export function employeeRepository(db: Db): EmployeeRepository {
  return {
    findById: (id) => db.employee.findUnique({ where: { id } }),
    findByEmail: (email) => db.employee.findUnique({ where: { email } }),
    create: (input) => db.employee.create({ data: { ...input, status: "ONBOARDING" } }),
    updateStatus: (id, status) => db.employee.update({ where: { id }, data: { status } }),
    startOffboarding: (id, endDate) =>
      db.employee.update({ where: { id }, data: { status: "OFFBOARDING", endDate } }),
    updateGithubUsername: (id, githubUsername) =>
      db.employee.update({ where: { id }, data: { githubUsername } }),
  };
}

export function taskRepository(db: Db): TaskRepository {
  return {
    findById: (id) => db.accessTask.findUnique({ where: { id } }),
    listByEmployee: (employeeId) =>
      db.accessTask.findMany({ where: { employeeId }, orderBy: { createdAt: "asc" } }),
    async createMany(tasks) {
      // createMany does not return rows on SQLite, so tasks are created one by one (few per employee).
      const created = [];
      for (const task of tasks) created.push(await db.accessTask.create({ data: task }));
      return created;
    },
    update: (id, patch) => db.accessTask.update({ where: { id }, data: patch }),
    async deleteMany(ids) {
      await db.accessTask.deleteMany({ where: { id: { in: [...ids] } } });
    },
  };
}

/** Insert-only (NFR-07): only `append` exists; the database also has triggers blocking UPDATE/DELETE. */
export function auditRepository(db: Db): AuditRepository {
  return {
    async append(event) {
      await db.auditLog.create({ data: event });
    },
  };
}

export function settingsRepository(db: Db): SettingsRepository {
  return {
    async get(key) {
      const row = await db.setting.findUnique({ where: { key } });
      return row?.value ?? null;
    },
    async set(key, value) {
      await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
    },
  };
}

export function createStore(db: Db): Store {
  return {
    users: userRepository(db),
    systems: systemRepository(db),
    templates: templateRepository(db),
    employees: employeeRepository(db),
    tasks: taskRepository(db),
    audit: auditRepository(db),
    settings: settingsRepository(db),
  };
}
