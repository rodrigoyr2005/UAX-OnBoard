import { formatDate } from "@/lib/dates";
import { DomainError, NotFoundError } from "@/lib/errors";
import { recordAudit } from "../audit/record";
import type { DomainDeps, NewEmployee } from "../ports";
import { generateGrantTasks, generateRevokeTasks, openGrantTasks } from "../tasks/generation";
import { isOpen } from "../tasks/rules";
import { runAutomatedTasks } from "../tasks/task-service";
import type { EmployeeRecord, TaskRecord } from "../types";
import { canChangeGithubUsername, canStartOffboarding } from "./status";
import { syncEmployeeStatus } from "./sync-status";

export interface LifecycleResult {
  employee: EmployeeRecord;
  tasks: TaskRecord[];
}

/**
 * FR-04 (UC-01): registers a new employee in ONBOARDING and generates one GRANT task per
 * system of the role template. Automated tasks (GitHub) are executed straight away (FR-07).
 */
export async function onboardEmployee(
  deps: DomainDeps,
  actorId: string,
  input: NewEmployee,
): Promise<LifecycleResult> {
  const created = await deps.uow.run(async (store) => {
    if (await store.employees.findByEmail(input.email)) {
      throw new DomainError("An employee with this email already exists");
    }
    const template = await store.templates.findById(input.roleTemplateId);
    if (!template) throw new NotFoundError("Role template");

    const now = deps.now();
    const employee = await store.employees.create(input);
    const tasks = await store.tasks.createMany(
      generateGrantTasks(employee.id, template.systems, input.startDate),
    );
    const systemNames = template.systems.filter((s) => s.active).map((s) => s.name);
    await recordAudit(
      store,
      {
        actorId,
        action: "EMPLOYEE_CREATED",
        entityType: "Employee",
        entityId: employee.id,
        details: {
          fullName: employee.fullName,
          roleTemplate: template.name,
          startDate: formatDate(input.startDate),
          grantTasks: tasks.length,
          systems: systemNames,
        },
      },
      now,
    );
    await syncEmployeeStatus(store, employee.id, now);
    return { employee, tasks };
  });

  await runAutomatedTasks(deps, created.tasks);
  return reload(deps, created.employee.id);
}

/**
 * FR-06 (UC-03): starts offboarding. One REVOKE task is generated for every system whose GRANT
 * task is DONE; grant tasks that were never completed are cancelled (and audited).
 */
export async function offboardEmployee(
  deps: DomainDeps,
  actorId: string,
  employeeId: string,
  endDate: Date,
): Promise<LifecycleResult> {
  const created = await deps.uow.run(async (store) => {
    const employee = await store.employees.findById(employeeId);
    if (!employee) throw new NotFoundError("Employee");
    if (!canStartOffboarding(employee.status)) {
      throw new DomainError("Offboarding has already been started for this employee");
    }
    if (endDate.getTime() < employee.startDate.getTime()) {
      throw new DomainError("The end date cannot be before the start date");
    }

    const now = deps.now();
    const existing = await store.tasks.listByEmployee(employeeId);
    const cancelled = openGrantTasks(existing);
    if (cancelled.length > 0) {
      await store.tasks.deleteMany(cancelled.map((t) => t.id));
      await recordAudit(
        store,
        {
          actorId,
          action: "GRANT_TASKS_CANCELLED",
          entityType: "Employee",
          entityId: employeeId,
          details: { reason: "Offboarding started", cancelledTasks: cancelled.length },
        },
        now,
      );
    }

    await store.employees.startOffboarding(employeeId, endDate);
    const tasks = await store.tasks.createMany(generateRevokeTasks(employeeId, existing, endDate));
    await recordAudit(
      store,
      {
        actorId,
        action: "OFFBOARDING_STARTED",
        entityType: "Employee",
        entityId: employeeId,
        details: { fullName: employee.fullName, endDate: formatDate(endDate), revokeTasks: tasks.length },
      },
      now,
    );
    await syncEmployeeStatus(store, employeeId, now);
    return { tasks };
  });

  await runAutomatedTasks(deps, created.tasks);
  return reload(deps, employeeId);
}

/**
 * FR-07: HR corrects the GitHub username of an employee (for example a typo that made the
 * automated task fail). Open automated tasks are retried straight away with the new username.
 * Once GitHub access has been processed for the current username it can no longer be changed,
 * otherwise the revocation would target a different account and leave an orphaned access.
 */
export async function updateGithubUsername(
  deps: DomainDeps,
  actorId: string,
  employeeId: string,
  githubUsername: string | null,
): Promise<LifecycleResult> {
  const openAutomated = await deps.uow.run(async (store) => {
    const employee = await store.employees.findById(employeeId);
    if (!employee) throw new NotFoundError("Employee");
    const tasks = await store.tasks.listByEmployee(employeeId);
    if (!canChangeGithubUsername(employee, tasks)) {
      throw new DomainError(
        employee.status === "OFFBOARDED"
          ? "This employee has already been offboarded"
          : `GitHub access was already processed for @${employee.githubUsername}; the username can no longer be changed`,
      );
    }
    if (employee.githubUsername === githubUsername) {
      throw new DomainError("The GitHub username has not changed");
    }
    const previous = employee.githubUsername;
    await store.employees.updateGithubUsername(employeeId, githubUsername);
    await recordAudit(
      store,
      {
        actorId,
        action: "EMPLOYEE_UPDATED",
        entityType: "Employee",
        entityId: employeeId,
        details: { field: "githubUsername", from: previous, to: githubUsername },
      },
      deps.now(),
    );
    return tasks.filter((task) => task.automated && isOpen(task));
  });

  if (githubUsername) await runAutomatedTasks(deps, openAutomated);
  return reload(deps, employeeId);
}

async function reload(deps: DomainDeps, employeeId: string): Promise<LifecycleResult> {
  return deps.uow.run(async (store) => {
    const employee = await store.employees.findById(employeeId);
    if (!employee) throw new NotFoundError("Employee");
    return { employee, tasks: await store.tasks.listByEmployee(employeeId) };
  });
}
