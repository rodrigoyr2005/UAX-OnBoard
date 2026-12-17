"use server";

import { runAction } from "@/app/action-utils";
import type { ActionState } from "@/components/FormMessage";
import { completeTask, failTask, retryTask } from "@/domain/tasks/task-service";
import { DomainError } from "@/lib/errors";
import { firstIssue, taskActionSchema } from "@/lib/validation";

const TASK_PATHS = ["/tasks", "/dashboard", "/employees", "/admin/audit"];

function parseTaskAction(formData: FormData) {
  const parsed = taskActionSchema.safeParse({
    taskId: formData.get("taskId"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) throw new DomainError(firstIssue(parsed.error));
  return parsed.data;
}

/** FR-05: mark a task as DONE. */
export async function completeTaskAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(
    "tasks:update",
    async (user, deps) => {
      const { taskId, note } = parseTaskAction(formData);
      await completeTask(deps, user.id, taskId, note);
      return "Task marked as done";
    },
    TASK_PATHS,
  );
}

/** FR-05: mark a task as FAILED with a note. */
export async function failTaskAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(
    "tasks:update",
    async (user, deps) => {
      const { taskId, note } = parseTaskAction(formData);
      await failTask(deps, user.id, taskId, note);
      return "Task marked as failed";
    },
    TASK_PATHS,
  );
}

/** FR-07 / NFR-03: retry an automated task. */
export async function retryTaskAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(
    "tasks:update",
    async (user, deps) => {
      const { taskId } = parseTaskAction(formData);
      const task = await retryTask(deps, user.id, taskId);
      if (task.status !== "DONE") throw new DomainError(`Retry failed: ${task.lastError ?? "unknown error"}`);
      return "Automation succeeded";
    },
    TASK_PATHS,
  );
}
