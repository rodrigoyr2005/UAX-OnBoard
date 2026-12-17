import type { AuditEvent } from "./audit/events";
import type { AccessConnector } from "./access/connector";
import type {
  EmployeeRecord,
  EmployeeStatus,
  NewTask,
  SystemRecord,
  SystemType,
  TaskRecord,
  TaskStatus,
  TemplateRecord,
  UserRecord,
} from "./types";

/**
 * Repository interfaces (ports). The domain depends only on these; src/infra/db implements
 * them with Prisma and the unit tests implement them in memory (dependency injection).
 */
export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
}

export interface SystemInput {
  name: string;
  description: string;
  type: SystemType;
}

export interface SystemRepository {
  findById(id: string): Promise<SystemRecord | null>;
  findByName(name: string): Promise<SystemRecord | null>;
  create(input: SystemInput): Promise<SystemRecord>;
  update(id: string, input: SystemInput): Promise<SystemRecord>;
  setActive(id: string, active: boolean): Promise<SystemRecord>;
}

export interface TemplateInput {
  name: string;
  description: string;
  systemIds: string[];
}

export interface TemplateRepository {
  findById(id: string): Promise<TemplateRecord | null>;
  findByName(name: string): Promise<TemplateRecord | null>;
  create(input: TemplateInput): Promise<TemplateRecord>;
  update(id: string, input: TemplateInput): Promise<TemplateRecord>;
}

export interface NewEmployee {
  fullName: string;
  email: string;
  department: string;
  githubUsername: string | null;
  roleTemplateId: string;
  startDate: Date;
}

export interface EmployeeRepository {
  findById(id: string): Promise<EmployeeRecord | null>;
  findByEmail(email: string): Promise<EmployeeRecord | null>;
  create(input: NewEmployee): Promise<EmployeeRecord>;
  updateStatus(id: string, status: EmployeeStatus): Promise<EmployeeRecord>;
  startOffboarding(id: string, endDate: Date): Promise<EmployeeRecord>;
  updateGithubUsername(id: string, githubUsername: string | null): Promise<EmployeeRecord>;
}

export interface TaskPatch {
  status: TaskStatus;
  completedAt?: Date | null;
  completedById?: string | null;
  notes?: string | null;
  lastError?: string | null;
}

export interface TaskRepository {
  findById(id: string): Promise<TaskRecord | null>;
  listByEmployee(employeeId: string): Promise<TaskRecord[]>;
  createMany(tasks: readonly NewTask[]): Promise<TaskRecord[]>;
  update(id: string, patch: TaskPatch): Promise<TaskRecord>;
  deleteMany(ids: readonly string[]): Promise<void>;
}

/** Insert-only by design (NFR-07): there is no update or delete method. */
export interface AuditRepository {
  append(event: AuditEvent): Promise<void>;
}

export interface SettingsRepository {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

export interface Store {
  users: UserRepository;
  systems: SystemRepository;
  templates: TemplateRepository;
  employees: EmployeeRepository;
  tasks: TaskRepository;
  audit: AuditRepository;
  settings: SettingsRepository;
}

/** Runs a function inside one database transaction. */
export interface UnitOfWork {
  run<T>(work: (store: Store) => Promise<T>): Promise<T>;
}

export interface DomainDeps {
  uow: UnitOfWork;
  connector: AccessConnector;
  now: () => Date;
}
