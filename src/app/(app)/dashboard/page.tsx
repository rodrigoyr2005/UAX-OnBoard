import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { daysOverdue } from "@/domain/alerts/orphans";
import { kpiCardsFor, type KpiCard } from "@/domain/dashboard/kpis";
import { can } from "@/domain/rbac/permissions";
import { getDashboardKpis, listOrphanedAccess } from "@/infra/db/queries";
import { requirePermission } from "@/infra/session/session";
import { formatDate } from "@/lib/dates";

export const metadata = { title: "Dashboard" };

const TONE_CLASSES: Record<KpiCard["tone"], string> = {
  neutral: "border-l-navy-700",
  info: "border-l-sky-600",
  warning: "border-l-amber-500",
  danger: "border-l-red-600",
};

const KPI_LINKS: Partial<Record<KpiCard["key"], string>> = {
  activeEmployees: "/employees?status=ACTIVE",
  onboardingEmployees: "/employees?status=ONBOARDING",
  offboardingEmployees: "/employees?status=OFFBOARDING",
  pendingTasks: "/tasks?status=PENDING",
  failedTasks: "/tasks?status=FAILED",
  overdueTasks: "/tasks?status=OVERDUE",
  orphanedAccesses: "#orphaned-access",
};

/** FR-10 role-aware KPIs + FR-08 orphaned access alerts. */
export default async function DashboardPage() {
  const user = await requirePermission("dashboard:view");
  const now = new Date();
  const showAlerts = can(user.role, "alerts:view");
  const [kpis, orphanData] = await Promise.all([
    getDashboardKpis(now),
    showAlerts ? listOrphanedAccess(now) : null,
  ]);
  const cards = kpiCardsFor(user.role);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${user.name}. Here is the state of access across the company.`}
      />

      {orphanData && orphanData.orphans.length > 0 ? (
        <section
          id="orphaned-access"
          role="alert"
          aria-labelledby="orphan-heading"
          className="mb-6 rounded-lg border-2 border-red-600 bg-red-50 p-5"
          data-testid="orphan-alert"
        >
          <h2 id="orphan-heading" className="flex items-center gap-2 text-lg font-bold text-red-900">
            <span aria-hidden="true">⚠</span> {orphanData.orphans.length} orphaned access
            {orphanData.orphans.length === 1 ? "" : "es"} detected
          </h2>
          <p className="mt-1 text-sm text-red-900">
            These accesses are still open more than {orphanData.threshold} days after the employee left.
            Revoke them now.
          </p>
          <ul className="mt-3 divide-y divide-red-200 rounded-md bg-white ring-1 ring-red-200">
            {orphanData.orphans.map((task) => (
              <li
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm"
              >
                <span>
                  <Link
                    href={`/employees/${task.employee.id}`}
                    className="font-semibold text-red-900 underline"
                  >
                    {task.employee.fullName}
                  </Link>{" "}
                  still has <strong>{task.system.name}</strong> access · left on{" "}
                  {formatDate(task.employee.endDate)} (
                  {task.employee.endDate ? daysOverdue(task.employee.endDate, now) : 0} days ago)
                </span>
                <span className="flex items-center gap-2">
                  <StatusBadge status="ORPHANED" label="Orphaned access" />
                  <StatusBadge status={task.status} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : showAlerts ? (
        <p
          role="status"
          className="mb-6 rounded-lg border border-green-300 bg-green-50 p-4 text-sm text-green-900"
        >
          ✓ No orphaned access: every revoke task is within the {orphanData?.threshold} day threshold.
        </p>
      ) : null}

      <section aria-labelledby="kpi-heading">
        <h2 id="kpi-heading" className="sr-only">
          Key indicators
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => {
            const href = KPI_LINKS[card.key];
            const content = (
              <>
                <span className="block text-sm font-medium text-slate-700">{card.label}</span>
                <span className="mt-1 block text-3xl font-bold text-navy-900" data-testid={`kpi-${card.key}`}>
                  {kpis[card.key]}
                </span>
              </>
            );
            return (
              <li key={card.key} className={`card border-l-4 ${TONE_CLASSES[card.tone]}`}>
                {href ? (
                  <Link href={href} className="block hover:opacity-80">
                    {content}
                  </Link>
                ) : (
                  content
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-2" aria-label="Shortcuts">
        {can(user.role, "employees:create") ? (
          <Link href="/employees/new" className="card block hover:border-accent-700">
            <span className="font-semibold text-navy-900">Register a new employee →</span>
            <span className="mt-1 block text-sm text-slate-700">
              Generate grant tasks from a role template.
            </span>
          </Link>
        ) : null}
        {can(user.role, "tasks:view") ? (
          <Link href="/tasks" className="card block hover:border-accent-700">
            <span className="font-semibold text-navy-900">Open the task queue →</span>
            <span className="mt-1 block text-sm text-slate-700">Execute pending grants and revocations.</span>
          </Link>
        ) : null}
        {can(user.role, "audit:view") ? (
          <Link href="/admin/audit" className="card block hover:border-accent-700">
            <span className="font-semibold text-navy-900">Review the audit log →</span>
            <span className="mt-1 block text-sm text-slate-700">
              Evidence of every change, exportable as CSV.
            </span>
          </Link>
        ) : null}
      </section>
    </>
  );
}
