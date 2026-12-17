/**
 * Core entity types of the domain (ENTITY layer).
 * They mirror the Prisma model but have no dependency on Prisma.
 */
export const ROLES = ["HR", "IT", "SECURITY_ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export const SYSTEM_TYPES = ["MANUAL", "AUTOMATED_GITHUB"] as const;
export type SystemType = (typeof SYSTEM_TYPES)[number];

export const EMPLOYEE_STATUSES = ["ONBOARDING", "ACTIVE", "OFFBOARDING", "OFFBOARDED"] as const;
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

export const TASK_TYPES = ["GRANT", "REVOKE"] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_STATUSES = ["PENDING", "DONE", "FAILED"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  active: boolean;
}

export interface SystemRecord {
  id: string;
  name: string;
  description: string;
  type: SystemType;
  active: boolean;
}

export interface TemplateRecord {
  id: string;
  name: string;
  description: string;
  systems: SystemRecord[];
}

export interface EmployeeRecord {
  id: string;
  fullName: string;
  email: string;
  department: string;
  githubUsername: string | null;
  roleTemplateId: string;
  status: EmployeeStatus;
  startDate: Date;
  endDate: Date | null;
  createdAt: Date;
}

export interface TaskRecord {
  id: string;
  employeeId: string;
  systemId: string;
  type: TaskType;
  status: TaskStatus;
  automated: boolean;
  dueDate: Date;
  completedAt: Date | null;
  completedById: string | null;
  notes: string | null;
  lastError: string | null;
  createdAt: Date;
}

export interface NewTask {
  employeeId: string;
  systemId: string;
  type: TaskType;
  automated: boolean;
  dueDate: Date;
}
