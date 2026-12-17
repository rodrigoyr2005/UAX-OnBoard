import type { EmployeeRecord, EmployeeStatus, TaskRecord } from "../types";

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

/**
 * FR-07: the GitHub username can be corrected until GitHub access has been processed for it.
 * After an automated task is DONE for the current username, changing it would make the
 * revocation target a different account (an orphaned access), so it is locked.
 */
export function canChangeGithubUsername(
  employee: Pick<EmployeeRecord, "status" | "githubUsername">,
  tasks: readonly Pick<TaskRecord, "automated" | "status">[],
): boolean {
  if (employee.status === "OFFBOARDED") return false;
  const processed = tasks.some((task) => task.automated && task.status === "DONE");
  return !(employee.githubUsername && processed);
}
