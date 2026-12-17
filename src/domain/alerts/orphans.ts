import { daysBetween } from "@/lib/dates";
import type { TaskRecord } from "../types";

export const DEFAULT_ORPHAN_THRESHOLD_DAYS = 3;
export const ORPHAN_THRESHOLD_KEY = "orphanThresholdDays";

export interface RevokeCandidate {
  task: Pick<TaskRecord, "id" | "type" | "status">;
  employeeEndDate: Date | null;
}

/**
 * FR-08: a REVOKE task still PENDING or FAILED more than N days after the employee's
 * end date is an orphaned access.
 */
export function isOrphaned(candidate: RevokeCandidate, thresholdDays: number, now: Date): boolean {
  const { task, employeeEndDate } = candidate;
  if (task.type !== "REVOKE" || employeeEndDate === null) return false;
  if (task.status !== "PENDING" && task.status !== "FAILED") return false;
  return daysBetween(employeeEndDate, now) > thresholdDays;
}

export function findOrphanedAccess<T extends RevokeCandidate>(
  candidates: readonly T[],
  thresholdDays: number,
  now: Date,
): T[] {
  return candidates.filter((candidate) => isOrphaned(candidate, thresholdDays, now));
}

/** Days elapsed since the end date (used to show how old an orphaned access is). */
export function daysOverdue(employeeEndDate: Date, now: Date): number {
  return daysBetween(employeeEndDate, now);
}

/** Parses the stored setting; falls back to the default for missing or invalid values. */
export function parseThreshold(value: string | null | undefined): number {
  if (value === null || value === undefined || value.trim() === "") return DEFAULT_ORPHAN_THRESHOLD_DAYS;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 365 ? parsed : DEFAULT_ORPHAN_THRESHOLD_DAYS;
}
