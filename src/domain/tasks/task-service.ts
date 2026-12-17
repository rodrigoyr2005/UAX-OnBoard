import { DomainError, NotFoundError } from "@/lib/errors";
import type { ConnectorResult } from "../access/connector";
import { recordAudit } from "../audit/record";
import { syncEmployeeStatus } from "../employees/sync-status";
import type { DomainDeps } from "../ports";
import type { TaskRecord } from "../types";
import { canComplete, canFail, canRetry } from "./rules";

const MAX_NOTE_LENGTH = 500;

function cleanNote(note: string | undefined | null): string | null {
  const trimmed = (note ?? "").trim();
  return trimmed === "" ? null : trimmed.slice(0, MAX_NOTE_LENGTH);
}

/** FR-05: IT marks an open task as DONE (optionally with a note). */
export async function completeTask(
  deps: DomainDeps,
  actorId: string,
  taskId: string,
  note?: string,
): Promise<TaskRecord> {
  return deps.uow.run(async (store) => {
    const task = await store.tasks.findById(taskId);
    if (!task) throw new NotFoundError("Task");
    if (!canComplete(task)) throw new DomainError("This task is already done");
    const now = deps.now();
    const updated = await store.tasks.update(taskId, {
      status: "DONE",
      completedAt: now,
      completedById: actorId,
      notes: cleanNote(note) ?? task.notes,
    });
    await recordAudit(
      store,
      {
        actorId,
        action: "TASK_COMPLETED",
        entityType: "AccessTask",
        entityId: taskId,
        details: { type: task.type, note: cleanNote(note) },
      },
      now,
    );
    await syncEmployeeStatus(store, task.employeeId, now);
    return updated;
  });
}

/** FR-05: IT marks an open task as FAILED. A note explaining why is mandatory. */
export async function failTask(
  deps: DomainDeps,
  actorId: string,
  taskId: string,
  note: string,
): Promise<TaskRecord> {
  const reason = cleanNote(note);
  if (!reason) throw new DomainError("A note is required when marking a task as failed");
  return deps.uow.run(async (store) => {
    const task = await store.tasks.findById(taskId);
    if (!task) throw new NotFoundError("Task");
    if (!canFail(task)) throw new DomainError("A completed task cannot be marked as failed");
    const now = deps.now();
    const updated = await store.tasks.update(taskId, { status: "FAILED", notes: reason });
    await recordAudit(
      store,
      {
        actorId,
        action: "TASK_FAILED",
        entityType: "AccessTask",
        entityId: taskId,
        details: { type: task.type, note: reason },
      },
      now,
    );
    return updated;
  });
}

async function callConnector(
  deps: DomainDeps,
  task: TaskRecord,
  username: string | null,
): Promise<ConnectorResult> {
  if (!username) return { ok: false, error: "The employee has no GitHub username" };
  try {
    return task.type === "GRANT"
      ? await deps.connector.grant(username)
      : await deps.connector.revoke(username);
  } catch {
    // NFR-03: a connector failure must never break the workflow.
    return { ok: false, error: "Unexpected error while contacting GitHub" };
  }
}

/**
 * FR-07 / NFR-03: executes an automated task through the AccessConnector.
 * Success completes the task; failure marks it FAILED with the error so it can be retried.
 * The external call happens outside any database transaction.
 */
export async function runAutomatedTask(deps: DomainDeps, taskId: string): Promise<TaskRecord> {
  const context = await deps.uow.run(async (store) => {
    const task = await store.tasks.findById(taskId);
    if (!task) throw new NotFoundError("Task");
    const employee = await store.employees.findById(task.employeeId);
    return { task, username: employee?.githubUsername ?? null };
  });
  if (!context.task.automated || !canRetry(context.task)) return context.task;

  const result = await callConnector(deps, context.task, context.username);

  return deps.uow.run(async (store) => {
    const now = deps.now();
    const updated = result.ok
      ? await store.tasks.update(taskId, {
          status: "DONE",
          completedAt: now,
          completedById: null,
          notes: result.message,
          lastError: null,
        })
      : await store.tasks.update(taskId, { status: "FAILED", lastError: result.error });
    await recordAudit(
      store,
      {
        actorId: null,
        action: result.ok ? "TASK_AUTOMATION_SUCCEEDED" : "TASK_AUTOMATION_FAILED",
        entityType: "AccessTask",
        entityId: taskId,
        details: {
          type: context.task.type,
          mode: deps.connector.mode,
          githubUsername: context.username,
          result: result.ok ? result.message : result.error,
        },
      },
      now,
    );
    await syncEmployeeStatus(store, context.task.employeeId, now);
    return updated;
  });
}

/** Runs several automated tasks one after another. */
export async function runAutomatedTasks(
  deps: DomainDeps,
  tasks: readonly TaskRecord[],
): Promise<TaskRecord[]> {
  const results: TaskRecord[] = [];
  for (const task of tasks.filter((t) => t.automated)) {
    results.push(await runAutomatedTask(deps, task.id));
  }
  return results;
}

/** FR-07: IT retries a FAILED (or still PENDING) automated task. */
export async function retryTask(deps: DomainDeps, actorId: string, taskId: string): Promise<TaskRecord> {
  await deps.uow.run(async (store) => {
    const task = await store.tasks.findById(taskId);
    if (!task) throw new NotFoundError("Task");
    if (!canRetry(task)) throw new DomainError("Only open automated tasks can be retried");
    await recordAudit(
      store,
      {
        actorId,
        action: "TASK_RETRY_REQUESTED",
        entityType: "AccessTask",
        entityId: taskId,
        details: { type: task.type },
      },
      deps.now(),
    );
  });
  return runAutomatedTask(deps, taskId);
}
