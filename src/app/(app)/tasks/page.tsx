import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { isOrphaned } from "@/domain/alerts/orphans";
import { can } from "@/domain/rbac/permissions";
import { canRetry, isOpen, isOverdue } from "@/domain/tasks/rules";
import { TASK_STATUSES, TASK_TYPES, type TaskStatus, type TaskType } from "@/domain/types";
import { listEmployeeOptions, listSystems, listTasks, orphanThreshold } from "@/infra/db/queries";
import { requirePermission } from "@/infra/session/session";
import { formatDate } from "@/lib/dates";
import { TaskActions } from "./TaskActions";

export const metadata = { title: "Task queue" };

type SearchParams = Promise<{ status?: string; type?: string; systemId?: string; employeeId?: string }>;

function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  return allowed.includes(value as T) ? (value as T) : undefined;
}

const label = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();

/** FR-05: IT task queue, filterable by status, type, system and employee. */
export default async function TasksPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requirePermission("tasks:view");
  const params = await searchParams;
  const filters = {
    status:
      params.status === undefined
        ? ("OPEN" as const)
        : pick<TaskStatus | "OPEN" | "OVERDUE">(params.status, [...TASK_STATUSES, "OPEN", "OVERDUE"]),
    type: pick<TaskType>(params.type, TASK_TYPES),
    systemId: params.systemId || undefined,
    employeeId: params.employeeId || undefined,
  };
  const now = new Date();
  const [{ rows: tasks, total }, systems, employees, threshold] = await Promise.all([
    listTasks(filters, now),
    listSystems(),
    listEmployeeOptions(),
    orphanThreshold(),
  ]);
  const canUpdate = can(user.role, "tasks:update");
  const canSeeEmployees = can(user.role, "employees:view");

  return (
    <>
      <PageHeader
        title="Task queue"
        icon="tasks"
        description="Access tasks to execute. GitHub tasks run automatically; failed ones can be retried."
      />

      <form
        className="card mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
        role="search"
        aria-label="Filter tasks"
      >
        <div>
          <label htmlFor="f-status" className="label">
            Status
          </label>
          <select id="f-status" name="status" defaultValue={filters.status ?? ""} className="input">
            <option value="OPEN">Open tasks</option>
            <option value="OVERDUE">Overdue tasks</option>
            <option value="">All statuses</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-type" className="label">
            Type
          </label>
          <select id="f-type" name="type" defaultValue={filters.type ?? ""} className="input">
            <option value="">Grant and revoke</option>
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {label(t)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-system" className="label">
            System
          </label>
          <select id="f-system" name="systemId" defaultValue={filters.systemId ?? ""} className="input">
            <option value="">All systems</option>
            {systems.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-employee" className="label">
            Employee
          </label>
          <select id="f-employee" name="employeeId" defaultValue={filters.employeeId ?? ""} className="input">
            <option value="">All employees</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.fullName}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn-primary whitespace-nowrap">
            <Icon name="filter" className="h-4 w-4" />
            Apply filters
          </button>
          <Link href="/tasks?status=" className="btn-secondary whitespace-nowrap">
            Show all
          </Link>
        </div>
      </form>

      <p className="mb-3 text-sm font-medium text-slate-700" aria-live="polite">
        {total} task{total === 1 ? "" : "s"} found
        {total > tasks.length
          ? ` — showing the first ${tasks.length}; use the filters to narrow the list`
          : ""}
      </p>
      {tasks.length === 0 ? (
        <EmptyState>No tasks match these filters.</EmptyState>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <caption className="sr-only">Access tasks</caption>
            <thead>
              <tr>
                <th scope="col">Employee</th>
                <th scope="col">System</th>
                <th scope="col">Type</th>
                <th scope="col">Status</th>
                <th scope="col">Due</th>
                <th scope="col">Details</th>
                {canUpdate ? <th scope="col">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => {
                const orphaned = isOrphaned({ task, employeeEndDate: task.employee.endDate }, threshold, now);
                const taskLabel = `${task.type.toLowerCase()} ${task.system.name} for ${task.employee.fullName}`;
                return (
                  <tr key={task.id} data-testid="task-row">
                    <td>
                      <span className="flex items-center gap-2.5 whitespace-nowrap">
                        <Avatar name={task.employee.fullName} size="sm" />
                        {canSeeEmployees ? (
                          <Link href={`/employees/${task.employee.id}`} className="link">
                            {task.employee.fullName}
                          </Link>
                        ) : (
                          task.employee.fullName
                        )}
                      </span>
                    </td>
                    <td className="font-medium">
                      {task.system.name}
                      {task.automated ? (
                        <span className="mt-0.5 flex items-center gap-1 text-xs font-normal text-sky-800">
                          <Icon name="bolt" className="h-3 w-3" />
                          automated
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <StatusBadge status={task.type} />
                    </td>
                    <td>
                      <span className="flex flex-wrap gap-1">
                        <StatusBadge status={task.status} />
                        {orphaned ? <StatusBadge status="ORPHANED" label="Orphaned access" /> : null}
                        {!orphaned && isOverdue(task, now) ? <StatusBadge status="OVERDUE" /> : null}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">{formatDate(task.dueDate)}</td>
                    <td className="max-w-xs text-xs text-slate-700">
                      {task.notes}
                      {task.lastError ? (
                        <span className="block text-red-800">Error: {task.lastError}</span>
                      ) : null}
                      {task.completedBy ? <span className="block">By {task.completedBy.name}</span> : null}
                    </td>
                    {canUpdate ? (
                      <td>
                        {isOpen(task) ? (
                          <TaskActions taskId={task.id} label={taskLabel} canRetry={canRetry(task)} />
                        ) : null}
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
