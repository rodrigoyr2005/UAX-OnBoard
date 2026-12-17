import { recordAudit } from "../audit/record";
import type { Store } from "../ports";
import type { EmployeeRecord } from "../types";
import { computeEmployeeStatus } from "./status";

/**
 * Recomputes the employee status from their tasks and persists it when it changes.
 * Status changes are attributed to the system (actor = null).
 */
export async function syncEmployeeStatus(
  store: Store,
  employeeId: string,
  now: Date,
): Promise<EmployeeRecord | null> {
  const employee = await store.employees.findById(employeeId);
  if (!employee) return null;
  const tasks = await store.tasks.listByEmployee(employeeId);
  const next = computeEmployeeStatus(employee.status, tasks);
  if (next === employee.status) return employee;

  const updated = await store.employees.updateStatus(employeeId, next);
  await recordAudit(
    store,
    {
      actorId: null,
      action: "EMPLOYEE_STATUS_CHANGED",
      entityType: "Employee",
      entityId: employeeId,
      details: { from: employee.status, to: next },
    },
    now,
  );
  return updated;
}
