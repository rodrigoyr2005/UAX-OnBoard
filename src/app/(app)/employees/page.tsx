import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { can } from "@/domain/rbac/permissions";
import { EMPLOYEE_STATUSES, type EmployeeStatus } from "@/domain/types";
import { listEmployees } from "@/infra/db/queries";
import { requirePermission } from "@/infra/session/session";
import { formatDate } from "@/lib/dates";

export const metadata = { title: "Employees" };

type SearchParams = Promise<{ status?: string; q?: string }>;

/** FR-04 / FR-06: employees and their access progress (HR, SECURITY_ADMIN). */
export default async function EmployeesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requirePermission("employees:view");
  const params = await searchParams;
  const status = EMPLOYEE_STATUSES.includes(params.status as EmployeeStatus)
    ? (params.status as EmployeeStatus)
    : undefined;
  const q = params.q?.trim().slice(0, 100) || undefined;
  const employees = await listEmployees({ status, q });

  return (
    <>
      <PageHeader
        title="Employees"
        icon="users"
        description="Joiners and leavers with the progress of their access tasks."
        actions={
          can(user.role, "employees:create") ? (
            <Link href="/employees/new" className="btn-primary">
              <Icon name="userPlus" className="h-4 w-4" />
              Register employee
            </Link>
          ) : null
        }
      />

      <form className="card mb-4 flex flex-wrap items-end gap-3" role="search" aria-label="Filter employees">
        <div className="min-w-48 flex-1">
          <label htmlFor="q" className="label">
            Search
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Name or email" className="input" />
        </div>
        <div className="min-w-44">
          <label htmlFor="status" className="label">
            Status
          </label>
          <select id="status" name="status" defaultValue={status ?? ""} className="input">
            <option value="">All statuses</option>
            {EMPLOYEE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn-secondary">
          <Icon name="filter" className="h-4 w-4" />
          Apply filters
        </button>
      </form>

      {employees.length === 0 ? (
        <EmptyState>No employees match these filters.</EmptyState>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <caption className="sr-only">Employees</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Department</th>
                <th scope="col">Role template</th>
                <th scope="col">Status</th>
                <th scope="col">Start</th>
                <th scope="col">End</th>
                <th scope="col">Progress</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => {
                const relevantType =
                  employee.status === "OFFBOARDING" || employee.status === "OFFBOARDED" ? "REVOKE" : "GRANT";
                const relevant = employee.tasks.filter((t) => t.type === relevantType);
                const done = relevant.filter((t) => t.status === "DONE").length;
                const percent = relevant.length === 0 ? 0 : Math.round((done / relevant.length) * 100);
                return (
                  <tr key={employee.id}>
                    <td>
                      <span className="flex items-center gap-3">
                        <Avatar name={employee.fullName} />
                        <span>
                          <Link href={`/employees/${employee.id}`} className="link">
                            {employee.fullName}
                          </Link>
                          <span className="block text-xs text-slate-600">{employee.email}</span>
                        </span>
                      </span>
                    </td>
                    <td>{employee.department}</td>
                    <td>{employee.roleTemplate.name}</td>
                    <td>
                      <StatusBadge status={employee.status} />
                    </td>
                    <td className="whitespace-nowrap">{formatDate(employee.startDate)}</td>
                    <td className="whitespace-nowrap">{formatDate(employee.endDate)}</td>
                    <td className="w-32 whitespace-nowrap text-slate-700">
                      <span className="text-xs">
                        {done}/{relevant.length} {relevantType === "GRANT" ? "granted" : "revoked"}
                      </span>
                      <span
                        className="mt-1 block h-1.5 w-24 overflow-hidden rounded-full bg-slate-100"
                        aria-hidden="true"
                      >
                        <span
                          className={`block h-full rounded-full ${relevantType === "GRANT" ? "bg-teal-500" : "bg-amber-500"}`}
                          style={{ width: `${percent}%` }}
                        />
                      </span>
                    </td>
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
