import { startOfUtcDay } from "@/lib/dates";
import type { TaskRecord } from "../types";

/** A task can be closed (DONE) or marked FAILED only while it is still open. */
export function isOpen(task: Pick<TaskRecord, "status">): boolean {
  return task.status === "PENDING" || task.status === "FAILED";
}

export function canComplete(task: Pick<TaskRecord, "status">): boolean {
  return isOpen(task);
}

export function canFail(task: Pick<TaskRecord, "status">): boolean {
  return isOpen(task);
}

/** FR-07 / NFR-03: automated tasks that are not DONE can be retried. */
export function canRetry(task: Pick<TaskRecord, "status" | "automated">): boolean {
  return task.automated && isOpen(task);
}

/** A task is overdue when it is still open and its due date is before today (UTC). */
export function isOverdue(task: Pick<TaskRecord, "status" | "dueDate">, now: Date): boolean {
  return isOpen(task) && task.dueDate.getTime() < startOfUtcDay(now).getTime();
}
