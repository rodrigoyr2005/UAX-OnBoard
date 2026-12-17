import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { isOrphaned } from "@/domain/alerts/orphans";
import { canChangeGithubUsername, canStartOffboarding } from "@/domain/employees/status";
import { can } from "@/domain/rbac/permissions";
import { isOverdue } from "@/domain/tasks/rules";
import { getEmployee, orphanThreshold } from "@/infra/db/queries";
import { requirePermission } from "@/infra/session/session";
import { formatDate, formatDateTime } from "@/lib/dates";
import { GithubUsernameForm } from "./GithubUsernameForm";
import { OffboardForm } from "./OffboardForm";

export const metadata = { title: "Employee" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; offboarded?: string }>;
};

/** FR-04 / FR-06: employee detail with all access tasks and the offboarding form. */
export default async function EmployeePage({ params, searchParams }: Props) {
  const user = await requirePermission("employees:view");
  const { id } = await params;
  const { created, offboarded } = await searchParams;
  const [employee, threshold] = await Promise.all([getEmployee(id), orphanThreshold()]);
  if (!employee) notFound();
  const now = new Date();
  const grants = employee.tasks.filter((t) => t.type === "GRANT");
  const revokes = employee.tasks.filter((t) => t.type === "REVOKE");
  const canEditUsername =
    can(user.role, "employees:update") && canChangeGithubUsername(employee, employee.tasks);
  const githubFailed = employee.tasks.some((t) => t.automated && t.status === "FAILED");

  const taskTable = (title: string, tasks: typeof employee.tasks) => (
    <section className="card overflow-x-auto" aria-labelledby={`${title}-heading`}>
      <h2 id={`${title}-heading`} className="mb-3 text-lg font-semibold text-navy-900">
        {title} ({tasks.filter((t) => t.status === "DONE").length}/{tasks.length} done)
      </h2>
      {tasks.length === 0 ? (
        <p className="text-sm text-slate-700">No tasks.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">System</th>
              <th scope="col">Status</th>
              <th scope="col">Due</th>
              <th scope="col">Completed</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.id} data-testid={`task-${task.type}-${task.system.name}`}>
                <td className="font-medium">
                  {task.system.name}
                  {task.automated ? <span className="ml-2 text-xs text-sky-800">automated</span> : null}
                </td>
                <td>
                  <span className="flex flex-wrap gap-1">
                    <StatusBadge status={task.status} />
                    {isOrphaned({ task, employeeEndDate: employee.endDate }, threshold, now) ? (
                      <StatusBadge status="ORPHANED" label="Orphaned access" />
                    ) : isOverdue(task, now) ? (
                      <StatusBadge status="OVERDUE" />
                    ) : null}
                  </span>
                </td>
                <td className="whitespace-nowrap">{formatDate(task.dueDate)}</td>
                <td className="text-slate-700">
                  {task.completedAt
                    ? `${formatDateTime(task.completedAt)} · ${task.completedBy?.name ?? "System (automation)"}`
                    : "—"}
                </td>
                <td className="max-w-xs text-slate-700">
                  {task.notes}
                  {task.lastError ? (
                    <span className="block text-red-800">Error: {task.lastError}</span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );

  return (
    <>
      <PageHeader
        title={employee.fullName}
        description={`${employee.department} · ${employee.roleTemplate.name} · ${employee.email}`}
        actions={
          <Link href="/employees" className="btn-secondary">
            Back to employees
          </Link>
        }
      />
      {created ? (
        <p
          role="status"
          className="mb-4 rounded-md bg-green-50 px-3 py-2 text-sm text-green-900 ring-1 ring-green-700/30"
        >
          Employee registered. {grants.length} grant tasks were generated.
        </p>
      ) : null}
      {offboarded ? (
        <p
          role="status"
          className="mb-4 rounded-md bg-green-50 px-3 py-2 text-sm text-green-900 ring-1 ring-green-700/30"
        >
          Offboarding started for {employee.fullName}: {revokes.length} revoke tasks generated.
        </p>
      ) : null}

      <dl className="card mb-6 grid gap-4 sm:grid-cols-4">
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-600">Status</dt>
          <dd className="mt-1" data-testid="employee-status">
            <StatusBadge status={employee.status} />
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-600">Start date</dt>
          <dd className="mt-1">{formatDate(employee.startDate)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-600">End date</dt>
          <dd className="mt-1">{formatDate(employee.endDate)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-600">GitHub username</dt>
          <dd className="mt-1" data-testid="github-username">
            {employee.githubUsername ?? "—"}
            {canEditUsername ? (
              <details className="mt-1 text-sm" open={githubFailed}>
                <summary className="link cursor-pointer">Change GitHub username</summary>
                <GithubUsernameForm employeeId={employee.id} current={employee.githubUsername ?? ""} />
              </details>
            ) : null}
          </dd>
        </div>
      </dl>

      <div className="space-y-6">
        {taskTable("Grant tasks", grants)}
        {revokes.length > 0 || employee.status === "OFFBOARDING" || employee.status === "OFFBOARDED"
          ? taskTable("Revoke tasks", revokes)
          : null}
        {can(user.role, "employees:offboard") && canStartOffboarding(employee.status) ? (
          <section className="card border-red-200" aria-labelledby="offboard-heading">
            <h2 id="offboard-heading" className="mb-3 text-lg font-semibold text-navy-900">
              Offboard employee
            </h2>
            <OffboardForm employeeId={employee.id} defaultEndDate={formatDate(now)} />
          </section>
        ) : null}
      </div>
    </>
  );
}
