import type { Role } from "../types";
import { can } from "../rbac/permissions";

/** FR-10: KPIs shown on the dashboard. */
export interface DashboardKpis {
  activeEmployees: number;
  onboardingEmployees: number;
  offboardingEmployees: number;
  pendingTasks: number;
  overdueTasks: number;
  failedTasks: number;
  orphanedAccesses: number;
}

export type KpiKey = keyof DashboardKpis;

export interface KpiCard {
  key: KpiKey;
  label: string;
  tone: "neutral" | "info" | "warning" | "danger";
}

const EMPLOYEE_CARDS: KpiCard[] = [
  { key: "activeEmployees", label: "Active employees", tone: "neutral" },
  { key: "onboardingEmployees", label: "Onboarding", tone: "info" },
  { key: "offboardingEmployees", label: "Offboarding", tone: "info" },
];

const TASK_CARDS: KpiCard[] = [
  { key: "pendingTasks", label: "Pending tasks", tone: "warning" },
  { key: "overdueTasks", label: "Overdue tasks", tone: "danger" },
  { key: "failedTasks", label: "Failed tasks", tone: "danger" },
];

const ORPHAN_CARD: KpiCard = { key: "orphanedAccesses", label: "Orphaned accesses", tone: "danger" };

/** Role-aware selection of KPI cards: each role sees what it can act on. */
export function kpiCardsFor(role: Role): KpiCard[] {
  const cards: KpiCard[] = [];
  if (can(role, "employees:view")) cards.push(...EMPLOYEE_CARDS);
  if (can(role, "tasks:view")) cards.push(...TASK_CARDS);
  if (can(role, "alerts:view")) cards.push(ORPHAN_CARD);
  return cards;
}
