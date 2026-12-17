import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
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
        description="Joiners and leavers with the progress of their access tasks."
        actions={
          can(user.role, "employees:create") ? (
            <Link href="/employees/new" className="btn-primary">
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
                return (
                  <tr key={employee.id}>
                    <td>
                      <Link href={`/employees/${employee.id}`} className="link">
                        {employee.fullName}
                      </Link>
                      <div className="text-xs text-slate-600">{employee.email}</div>
                    </td>
                    <td>{employee.department}</td>
                    <td>{employee.roleTemplate.name}</td>
                    <td>
                      <StatusBadge status={employee.status} />
                    </td>
                    <td className="whitespace-nowrap">{formatDate(employee.startDate)}</td>
                    <td className="whitespace-nowrap">{formatDate(employee.endDate)}</td>
                    <td className="whitespace-nowrap text-slate-700">
                      {done}/{relevant.length} {relevantType === "GRANT" ? "granted" : "revoked"}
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
