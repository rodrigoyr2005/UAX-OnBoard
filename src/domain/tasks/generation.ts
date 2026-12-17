import type { NewTask, SystemRecord, TaskRecord } from "../types";

/** FR-04: one GRANT task per active system of the role template, due on the start date. */
export function generateGrantTasks(
  employeeId: string,
  systems: readonly SystemRecord[],
  startDate: Date,
): NewTask[] {
  return systems
    .filter((system) => system.active)
    .map((system) => ({
      employeeId,
      systemId: system.id,
      type: "GRANT" as const,
      automated: system.type === "AUTOMATED_GITHUB",
      dueDate: startDate,
    }));
}

/** FR-06: one REVOKE task for every system whose GRANT task is DONE, due on the end date. */
export function generateRevokeTasks(
  employeeId: string,
  tasks: readonly TaskRecord[],
  endDate: Date,
): NewTask[] {
  const granted = tasks.filter((task) => task.type === "GRANT" && task.status === "DONE");
  const uniqueBySystem = new Map(granted.map((task) => [task.systemId, task]));
  return [...uniqueBySystem.values()].map((task) => ({
    employeeId,
    systemId: task.systemId,
    type: "REVOKE" as const,
    automated: task.automated,
    dueDate: endDate,
  }));
}

/** GRANT tasks that were never completed: they are cancelled when offboarding starts. */
export function openGrantTasks(tasks: readonly TaskRecord[]): TaskRecord[] {
  return tasks.filter((task) => task.type === "GRANT" && task.status !== "DONE");
}
