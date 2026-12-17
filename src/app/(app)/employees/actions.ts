"use server";

import { redirect } from "next/navigation";
import { runAction } from "@/app/action-utils";
import type { ActionState } from "@/components/FormMessage";
import {
  offboardEmployee,
  onboardEmployee,
  updateGithubUsername,
} from "@/domain/employees/lifecycle-service";
import { DomainError } from "@/lib/errors";
import { employeeSchema, firstIssue, githubUsernameSchema, offboardSchema } from "@/lib/validation";

const LIFECYCLE_PATHS = ["/dashboard", "/employees", "/tasks", "/admin/audit"];

/** FR-04 (UC-01): HR registers a new employee; GRANT tasks are generated from the role template. */
export async function createEmployeeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let employeeId = "";
  const result = await runAction(
    "employees:create",
    async (user, deps) => {
      const parsed = employeeSchema.safeParse({
        fullName: formData.get("fullName"),
        email: formData.get("email"),
        department: formData.get("department"),
        roleTemplateId: formData.get("roleTemplateId"),
        startDate: formData.get("startDate"),
        githubUsername: formData.get("githubUsername") ?? "",
      });
      if (!parsed.success) throw new DomainError(firstIssue(parsed.error));
      const { employee, tasks } = await onboardEmployee(deps, user.id, parsed.data);
      employeeId = employee.id;
      return `${employee.fullName} registered with ${tasks.length} grant tasks`;
    },
    LIFECYCLE_PATHS,
  );
  if (result.ok && employeeId) redirect(`/employees/${employeeId}?created=1`);
  return result;
}

/** FR-06 (UC-03): HR starts offboarding; REVOKE tasks are generated for every granted system. */
export async function offboardEmployeeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const employeeId = String(formData.get("employeeId") ?? "");
  const result = await runAction(
    "employees:offboard",
    async (user, deps) => {
      const parsed = offboardSchema.safeParse({
        employeeId: formData.get("employeeId"),
        endDate: formData.get("endDate"),
      });
      if (!parsed.success) throw new DomainError(firstIssue(parsed.error));
      const { employee, tasks } = await offboardEmployee(
        deps,
        user.id,
        parsed.data.employeeId,
        parsed.data.endDate,
      );
      const revokes = tasks.filter((t) => t.type === "REVOKE");
      return `Offboarding started for ${employee.fullName}: ${revokes.length} revoke tasks generated`;
    },
    LIFECYCLE_PATHS,
  );
  if (result.ok) redirect(`/employees/${employeeId}?offboarded=1`);
  return result;
}

/** FR-07: HR corrects the GitHub username; open automated tasks are retried with the new one. */
export async function updateGithubUsernameAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(
    "employees:update",
    async (user, deps) => {
      const parsed = githubUsernameSchema.safeParse({
        employeeId: formData.get("employeeId"),
        githubUsername: formData.get("githubUsername") ?? "",
      });
      if (!parsed.success) throw new DomainError(firstIssue(parsed.error));
      const { tasks } = await updateGithubUsername(
        deps,
        user.id,
        parsed.data.employeeId,
        parsed.data.githubUsername,
      );
      const failed = tasks.find((task) => task.automated && task.status === "FAILED");
      if (failed)
        return `GitHub username saved. The automated task still fails: ${failed.lastError ?? "see the task"}`;
      return parsed.data.githubUsername
        ? "GitHub username saved. Open GitHub tasks were retried."
        : "GitHub username removed.";
    },
    LIFECYCLE_PATHS,
  );
}
