import type { AccessConnector, ConnectorResult } from "@/domain/access/connector";
import type { AuditEvent } from "@/domain/audit/events";
import type {
  DomainDeps,
  NewEmployee,
  Store,
  SystemInput,
  TaskPatch,
  TemplateInput,
  UnitOfWork,
} from "@/domain/ports";
import type { EmployeeRecord, SystemRecord, TaskRecord, TemplateRecord, UserRecord } from "@/domain/types";

/** In-memory implementation of the repository ports, used by the unit tests. */
export class MemoryStore implements Store {
  usersData: UserRecord[] = [];
  systemsData: SystemRecord[] = [];
  templatesData: { id: string; name: string; description: string; systemIds: string[] }[] = [];
  employeesData: EmployeeRecord[] = [];
  tasksData: TaskRecord[] = [];
  auditData: AuditEvent[] = [];
  settingsData = new Map<string, string>();
  private seq = 0;

  nextId(prefix: string): string {
    this.seq += 1;
    return `${prefix}-${this.seq}`;
  }

  private template(id: string): TemplateRecord | null {
    const row = this.templatesData.find((t) => t.id === id);
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      systems: this.systemsData.filter((s) => row.systemIds.includes(s.id)),
    };
  }

  users = {
    findByEmail: async (email: string) => this.usersData.find((u) => u.email === email) ?? null,
    findById: async (id: string) => this.usersData.find((u) => u.id === id) ?? null,
  };

  systems = {
    findById: async (id: string) => this.systemsData.find((s) => s.id === id) ?? null,
    findByName: async (name: string) =>
      this.systemsData.find((s) => s.name.toLowerCase() === name.toLowerCase()) ?? null,
    create: async (input: SystemInput) => {
      const system: SystemRecord = { id: this.nextId("sys"), active: true, ...input };
      this.systemsData.push(system);
      return system;
    },
    update: async (id: string, input: SystemInput) => {
      const system = this.systemsData.find((s) => s.id === id)!;
      Object.assign(system, input);
      return system;
    },
    setActive: async (id: string, active: boolean) => {
      const system = this.systemsData.find((s) => s.id === id)!;
      system.active = active;
      return system;
    },
  };

  templates = {
    findById: async (id: string) => this.template(id),
    findByName: async (name: string) => {
      const row = this.templatesData.find((t) => t.name.toLowerCase() === name.toLowerCase());
      return row ? this.template(row.id) : null;
    },
    create: async (input: TemplateInput) => {
      const id = this.nextId("tpl");
      this.templatesData.push({
        id,
        name: input.name,
        description: input.description,
        systemIds: [...input.systemIds],
      });
      return this.template(id)!;
    },
    update: async (id: string, input: TemplateInput) => {
      const row = this.templatesData.find((t) => t.id === id)!;
      Object.assign(row, {
        name: input.name,
        description: input.description,
        systemIds: [...input.systemIds],
      });
      return this.template(id)!;
    },
  };

  employees = {
    findById: async (id: string) => this.employeesData.find((e) => e.id === id) ?? null,
    findByEmail: async (email: string) => this.employeesData.find((e) => e.email === email) ?? null,
    create: async (input: NewEmployee) => {
      const employee: EmployeeRecord = {
        id: this.nextId("emp"),
        status: "ONBOARDING",
        endDate: null,
        createdAt: new Date(),
        ...input,
      };
      this.employeesData.push(employee);
      return employee;
    },
    updateStatus: async (id: string, status: EmployeeRecord["status"]) => {
      const employee = this.employeesData.find((e) => e.id === id)!;
      employee.status = status;
      return employee;
    },
    startOffboarding: async (id: string, endDate: Date) => {
      const employee = this.employeesData.find((e) => e.id === id)!;
      employee.status = "OFFBOARDING";
      employee.endDate = endDate;
      return employee;
    },
    updateGithubUsername: async (id: string, githubUsername: string | null) => {
      const employee = this.employeesData.find((e) => e.id === id)!;
      employee.githubUsername = githubUsername;
      return employee;
    },
  };

  tasks = {
    findById: async (id: string) => this.tasksData.find((t) => t.id === id) ?? null,
    listByEmployee: async (employeeId: string) => this.tasksData.filter((t) => t.employeeId === employeeId),
    createMany: async (tasks: readonly Parameters<Store["tasks"]["createMany"]>[0][number][]) =>
      tasks.map((task) => {
        const record: TaskRecord = {
          id: this.nextId("task"),
          status: "PENDING",
          completedAt: null,
          completedById: null,
          notes: null,
          lastError: null,
          createdAt: new Date(),
          ...task,
        };
        this.tasksData.push(record);
        return record;
      }),
    update: async (id: string, patch: TaskPatch) => {
      const task = this.tasksData.find((t) => t.id === id)!;
      Object.assign(task, Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)));
      return task;
    },
    deleteMany: async (ids: readonly string[]) => {
      this.tasksData = this.tasksData.filter((t) => !ids.includes(t.id));
    },
  };

  audit = {
    append: async (event: AuditEvent) => {
      this.auditData.push(event);
    },
  };

  settings = {
    get: async (key: string) => this.settingsData.get(key) ?? null,
    set: async (key: string, value: string) => {
      this.settingsData.set(key, value);
    },
  };

  actions(): string[] {
    return this.auditData.map((e) => e.action);
  }
}

/** Connector double that records calls and returns scripted results. */
export class FakeConnector implements AccessConnector {
  readonly mode = "mock" as const;
  calls: { op: "grant" | "revoke"; username: string }[] = [];
  result: ConnectorResult | Error = { ok: true, message: "ok" };

  async grant(username: string): Promise<ConnectorResult> {
    this.calls.push({ op: "grant", username });
    if (this.result instanceof Error) throw this.result;
    return this.result;
  }

  async revoke(username: string): Promise<ConnectorResult> {
    this.calls.push({ op: "revoke", username });
    if (this.result instanceof Error) throw this.result;
    return this.result;
  }
}

export const NOW = new Date("2026-12-17T10:00:00.000Z");

export function createDeps(store = new MemoryStore(), connector = new FakeConnector()) {
  const uow: UnitOfWork = { run: (work) => work(store) };
  const deps: DomainDeps = { uow, connector, now: () => NOW };
  return { store, connector, deps };
}

/** Seeds the four standard systems and a Developer template. */
export async function seedCatalog(store: MemoryStore) {
  const email = await store.systems.create({ name: "Email", description: "", type: "MANUAL" });
  const vpn = await store.systems.create({ name: "VPN", description: "", type: "MANUAL" });
  const slack = await store.systems.create({ name: "Slack", description: "", type: "MANUAL" });
  const github = await store.systems.create({ name: "GitHub", description: "", type: "AUTOMATED_GITHUB" });
  const developer = await store.templates.create({
    name: "Developer",
    description: "",
    systemIds: [email.id, vpn.id, slack.id, github.id],
  });
  return { email, vpn, slack, github, developer };
}
