import "server-only";
import type { Prisma } from "@prisma/client";
import { findOrphanedAccess } from "@/domain/alerts/orphans";
import type { DashboardKpis } from "@/domain/dashboard/kpis";
import { getOrphanThreshold } from "@/domain/settings/settings-service";
import type { EmployeeStatus, TaskStatus, TaskType } from "@/domain/types";
import { startOfUtcDay } from "@/lib/dates";
import { prisma } from "./client";
import { createStore } from "./repositories";

/** Read-only queries used by pages (the "query" side; commands go through the domain services). */

export function listSystems() {
  return prisma.system.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] });
}

export function listActiveSystems() {
  return prisma.system.findMany({ where: { active: true }, orderBy: { name: "asc" } });
}

export function listTemplates() {
  return prisma.roleTemplate.findMany({
    orderBy: { name: "asc" },
    include: { systems: { orderBy: { name: "asc" } }, _count: { select: { employees: true } } },
  });
}

export async function orphanThreshold(): Promise<number> {
  return getOrphanThreshold(createStore(prisma));
}

export interface EmployeeFilters {
  status?: EmployeeStatus;
  q?: string;
}

export function listEmployees(filters: EmployeeFilters) {
  const where: Prisma.EmployeeWhereInput = {};
  if (filters.status) where.status = filters.status;
  if (filters.q) where.OR = [{ fullName: { contains: filters.q } }, { email: { contains: filters.q } }];
  return prisma.employee.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    include: {
      roleTemplate: { select: { name: true } },
      tasks: { select: { status: true, type: true } },
    },
    take: 500,
  });
}

export function getEmployee(id: string) {
  return prisma.employee.findUnique({
    where: { id },
    include: {
      roleTemplate: { select: { name: true } },
      tasks: {
        orderBy: [{ type: "asc" }, { createdAt: "asc" }],
        include: { system: { select: { name: true, type: true } }, completedBy: { select: { name: true } } },
      },
    },
  });
}

export interface TaskFilters {
  /** "OPEN" = PENDING or FAILED (the default view of the queue); "OVERDUE" = open and past the due date. */
  status?: TaskStatus | "OPEN" | "OVERDUE";
  type?: TaskType;
  systemId?: string;
  employeeId?: string;
}

/** The queue shows at most this many rows; the page says so when there are more. */
export const TASK_PAGE_SIZE = 300;

function taskWhere(filters: TaskFilters, now: Date): Prisma.AccessTaskWhereInput {
  const where: Prisma.AccessTaskWhereInput = {};
  if (filters.status === "OPEN" || filters.status === "OVERDUE") where.status = { in: ["PENDING", "FAILED"] };
  else if (filters.status) where.status = filters.status;
  if (filters.status === "OVERDUE") where.dueDate = { lt: startOfUtcDay(now) };
  if (filters.type) where.type = filters.type;
  if (filters.systemId) where.systemId = filters.systemId;
  if (filters.employeeId) where.employeeId = filters.employeeId;
  return where;
}

/** FR-05: the IT task queue with filters. Open tasks first, oldest due date first. */
export async function listTasks(filters: TaskFilters, now: Date = new Date()) {
  const where = taskWhere(filters, now);
  const [rows, total] = await Promise.all([
    prisma.accessTask.findMany({
      where,
      orderBy: [{ status: "desc" }, { dueDate: "asc" }, { createdAt: "asc" }],
      include: {
        system: { select: { name: true, type: true } },
        employee: { select: { id: true, fullName: true, githubUsername: true, endDate: true } },
        completedBy: { select: { name: true } },
      },
      take: TASK_PAGE_SIZE,
    }),
    prisma.accessTask.count({ where }),
  ]);
  return { rows, total };
}

export function listEmployeeOptions() {
  return prisma.employee.findMany({ select: { id: true, fullName: true }, orderBy: { fullName: "asc" } });
}

/** FR-08: open REVOKE tasks older than the threshold. */
export async function listOrphanedAccess(now: Date = new Date()) {
  const threshold = await orphanThreshold();
  const candidates = await prisma.accessTask.findMany({
    where: { type: "REVOKE", status: { in: ["PENDING", "FAILED"] } },
    include: {
      system: { select: { name: true } },
      employee: { select: { id: true, fullName: true, endDate: true } },
    },
    orderBy: { dueDate: "asc" },
  });
  const orphans = findOrphanedAccess(
    candidates.map((task) => ({ task, employeeEndDate: task.employee.endDate })),
    threshold,
    now,
  ).map((c) => c.task);
  return { threshold, orphans };
}

/** FR-10: dashboard KPIs computed with indexed COUNT queries. */
export async function getDashboardKpis(now: Date = new Date()): Promise<DashboardKpis> {
  const today = startOfUtcDay(now);
  const [active, onboarding, offboarding, pending, overdue, failed, orphanData] = await Promise.all([
    prisma.employee.count({ where: { status: "ACTIVE" } }),
    prisma.employee.count({ where: { status: "ONBOARDING" } }),
    prisma.employee.count({ where: { status: "OFFBOARDING" } }),
    prisma.accessTask.count({ where: { status: "PENDING" } }),
    prisma.accessTask.count({ where: { status: { in: ["PENDING", "FAILED"] }, dueDate: { lt: today } } }),
    prisma.accessTask.count({ where: { status: "FAILED" } }),
    listOrphanedAccess(now),
  ]);
  return {
    activeEmployees: active,
    onboardingEmployees: onboarding,
    offboardingEmployees: offboarding,
    pendingTasks: pending,
    overdueTasks: overdue,
    failedTasks: failed,
    orphanedAccesses: orphanData.orphans.length,
  };
}

export interface AuditFilters {
  action?: string;
  entityType?: string;
  actorId?: string;
  from?: Date;
  to?: Date;
}

export function auditWhere(filters: AuditFilters): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};
  if (filters.action) where.action = filters.action;
  if (filters.entityType) where.entityType = filters.entityType;
  if (filters.actorId === "system") where.actorId = null;
  else if (filters.actorId) where.actorId = filters.actorId;
  if (filters.from || filters.to) where.timestamp = { gte: filters.from, lt: filters.to };
  return where;
}

/** FR-09: audit log, newest first. */
export function listAudit(filters: AuditFilters, take = 200) {
  return prisma.auditLog.findMany({
    where: auditWhere(filters),
    orderBy: { timestamp: "desc" },
    include: { actor: { select: { name: true, email: true } } },
    take,
  });
}

export function listUsers() {
  return prisma.user.findMany({ select: { id: true, name: true, role: true }, orderBy: { name: "asc" } });
}
