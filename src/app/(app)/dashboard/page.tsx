import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { Icon, type IconName } from "@/components/Icon";
import { StatusBadge } from "@/components/StatusBadge";
import { daysOverdue } from "@/domain/alerts/orphans";
import { kpiCardsFor, type KpiCard } from "@/domain/dashboard/kpis";
import { can } from "@/domain/rbac/permissions";
import { getDashboardKpis, listOrphanedAccess } from "@/infra/db/queries";
import { requirePermission } from "@/infra/session/session";
import { formatDate } from "@/lib/dates";

export const metadata = { title: "Dashboard" };

const TONE_CLASSES: Record<KpiCard["tone"], { tile: string; bar: string }> = {
  neutral: { tile: "bg-teal-50 text-teal-700 ring-teal-600/20", bar: "from-teal-500 to-teal-300" },
  info: { tile: "bg-sky-50 text-sky-700 ring-sky-600/20", bar: "from-sky-500 to-sky-300" },
  warning: { tile: "bg-amber-50 text-amber-700 ring-amber-600/20", bar: "from-amber-500 to-amber-300" },
  danger: { tile: "bg-red-50 text-red-700 ring-red-600/20", bar: "from-red-500 to-rose-300" },
};

const KPI_ICONS: Record<KpiCard["key"], IconName> = {
  activeEmployees: "userCheck",
  onboardingEmployees: "userPlus",
  offboardingEmployees: "userMinus",
  pendingTasks: "clock",
  overdueTasks: "calendar",
  failedTasks: "failed",
  orphanedAccesses: "alert",
};

function greeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 19) return "Good afternoon";
  return "Good evening";
}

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

  const firstName = user.name.split(" ")[0];
  const workforce = [
    { key: "onboarding", label: "Onboarding", value: kpis.onboardingEmployees, colour: "bg-sky-500" },
    { key: "active", label: "Active", value: kpis.activeEmployees, colour: "bg-teal-500" },
    { key: "offboarding", label: "Offboarding", value: kpis.offboardingEmployees, colour: "bg-amber-500" },
  ];
  const workforceTotal = workforce.reduce((sum, item) => sum + item.value, 0);
  const openWork = kpis.pendingTasks + kpis.failedTasks;

  return (
    <>
      <section className="relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-accent-800 p-6 text-white shadow-xl shadow-navy-900/20 md:p-8">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-sky-400/10 blur-3xl"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-teal-200">
              {greeting(now)}, {firstName}
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight md:text-4xl">Dashboard</h1>
            <p className="mt-2 max-w-xl text-sm text-slate-200">
              Welcome back, {user.name}. Here is the state of access across the company.
            </p>
          </div>
          <dl className="flex gap-3">
            <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15 backdrop-blur">
              <dt className="text-xs text-slate-200">Open tasks</dt>
              <dd className="text-2xl font-bold">{openWork}</dd>
            </div>
            {showAlerts ? (
              <div
                className={`rounded-2xl px-4 py-3 ring-1 backdrop-blur ${
                  kpis.orphanedAccesses > 0 ? "bg-red-500/25 ring-red-300/40" : "bg-white/10 ring-white/15"
                }`}
              >
                <dt className="text-xs text-slate-200">Orphaned</dt>
                <dd className="text-2xl font-bold">{kpis.orphanedAccesses}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </section>

      {orphanData && orphanData.orphans.length > 0 ? (
        <section
          id="orphaned-access"
          role="alert"
          aria-labelledby="orphan-heading"
          className="mb-7 overflow-hidden rounded-2xl border border-red-300 bg-gradient-to-br from-red-50 to-rose-50 shadow-lg shadow-red-900/10"
          data-testid="orphan-alert"
        >
          <div className="flex items-start gap-4 border-b border-red-200 p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-600 text-white shadow-md shadow-red-900/30">
              <Icon name="alert" className="h-6 w-6" />
            </span>
            <div>
              <h2 id="orphan-heading" className="text-lg font-bold text-red-900">
                {orphanData.orphans.length} orphaned access
                {orphanData.orphans.length === 1 ? "" : "es"} detected
              </h2>
              <p className="mt-0.5 text-sm text-red-900">
                These accesses are still open more than {orphanData.threshold} days after the employee left.
                Revoke them now.
              </p>
            </div>
          </div>
          <ul className="divide-y divide-red-100 bg-white/70">
            {orphanData.orphans.map((task) => (
              <li
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
              >
                <span className="flex items-center gap-3">
                  <Avatar name={task.employee.fullName} size="sm" />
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
          className="mb-7 flex items-center gap-3 rounded-2xl border border-green-300 bg-green-50 p-4 text-sm text-green-900"
        >
          <Icon name="check" className="h-5 w-5 text-green-700" />
          No orphaned access: every revoke task is within the {orphanData?.threshold} day threshold.
        </p>
      ) : null}

      <section aria-labelledby="kpi-heading">
        <h2 id="kpi-heading" className="sr-only">
          Key indicators
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => {
            const href = KPI_LINKS[card.key];
            const tone = TONE_CLASSES[card.tone];
            const content = (
              <>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${tone.bar}`}
                />
                <span className="flex items-start justify-between gap-3">
                  <span className="text-sm font-medium text-slate-700">{card.label}</span>
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ring-1 ${tone.tile}`}>
                    <Icon name={KPI_ICONS[card.key]} />
                  </span>
                </span>
                <span
                  className="mt-2 block text-4xl font-bold tracking-tight text-navy-900"
                  data-testid={`kpi-${card.key}`}
                >
                  {kpis[card.key]}
                </span>
                {href ? (
                  <span className="mt-2 flex items-center gap-1 text-xs font-medium text-accent-700">
                    View details <Icon name="arrowRight" className="h-3.5 w-3.5" />
                  </span>
                ) : null}
              </>
            );
            return (
              <li key={card.key} className="card card-hover relative overflow-hidden p-0">
                {href ? (
                  <Link href={href} className="block p-5">
                    {content}
                  </Link>
                ) : (
                  <div className="p-5">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {can(user.role, "employees:view") && workforceTotal > 0 ? (
        <section className="card mt-6" aria-labelledby="workforce-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="workforce-heading" className="section-title">
              Employees in the access lifecycle
            </h2>
            <p className="text-sm text-slate-700">{workforceTotal} employees with open or granted access</p>
          </div>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            {workforce.map((item) =>
              item.value > 0 ? (
                <span
                  key={item.key}
                  className={`${item.colour} h-full`}
                  style={{ width: `${(item.value / workforceTotal) * 100}%` }}
                />
              ) : null,
            )}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
            {workforce.map((item) => (
              <li key={item.key} className="flex items-center gap-2">
                <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${item.colour}`} />
                {item.label}: <strong className="text-navy-900">{item.value}</strong>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-6 grid gap-4 md:grid-cols-3" aria-label="Shortcuts">
        {can(user.role, "employees:create") ? (
          <Shortcut
            href="/employees/new"
            icon="userPlus"
            title="Register a new employee"
            text="Generate grant tasks from a role template."
          />
        ) : null}
        {can(user.role, "tasks:view") ? (
          <Shortcut
            href="/tasks"
            icon="tasks"
            title="Open the task queue"
            text="Execute pending grants and revocations."
          />
        ) : null}
        {can(user.role, "audit:view") ? (
          <Shortcut
            href="/admin/audit"
            icon="audit"
            title="Review the audit log"
            text="Evidence of every change, exportable as CSV."
          />
        ) : null}
      </section>
    </>
  );
}

function Shortcut({
  href,
  icon,
  title,
  text,
}: {
  href: string;
  icon: IconName;
  title: string;
  text: string;
}) {
  return (
    <Link href={href} className="card card-hover group flex items-start gap-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-50 text-accent-700 ring-1 ring-accent-600/20 transition-colors group-hover:bg-accent-700 group-hover:text-white">
        <Icon name={icon} />
      </span>
      <span>
        <span className="font-semibold text-navy-900">
          {title}{" "}
          <Icon
            name="arrowRight"
            className="inline h-4 w-4 align-[-2px] transition-transform group-hover:translate-x-0.5"
          />
        </span>
        <span className="mt-1 block text-sm text-slate-700">{text}</span>
      </span>
    </Link>
  );
}
