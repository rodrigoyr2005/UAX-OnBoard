import type { EmployeeStatus, TaskRecord } from "../types";

/**
 * Status transition rules (CLAUDE.md section 5). Computed by the domain, never set from the UI.
 * - ONBOARDING → ACTIVE when every GRANT task is DONE.
 * - OFFBOARDING → OFFBOARDED when every REVOKE task is DONE.
 */
export function computeEmployeeStatus(
  current: EmployeeStatus,
  tasks: readonly Pick<TaskRecord, "type" | "status">[],
): EmployeeStatus {
  const allDone = (type: TaskRecord["type"]) =>
    tasks.filter((task) => task.type === type).every((task) => task.status === "DONE");

  if (current === "ONBOARDING" && allDone("GRANT")) return "ACTIVE";
  if (current === "OFFBOARDING" && allDone("REVOKE")) return "OFFBOARDED";
  return current;
}

/** Offboarding can only start for employees who are onboarding or active. */
export function canStartOffboarding(status: EmployeeStatus): boolean {
  return status === "ONBOARDING" || status === "ACTIVE";
}
