import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { AUDIT_ACTIONS, ENTITY_TYPES } from "@/domain/audit/events";
import { listAudit, listUsers } from "@/infra/db/queries";
import { requirePermission } from "@/infra/session/session";
import { formatDate, formatDateTime } from "@/lib/dates";
import { auditFilterSchema, auditFiltersToQuery } from "@/lib/validation";

export const metadata = { title: "Audit log" };

const PAGE_SIZE = 200;

function formatDetails(details: string): string {
  try {
    const parsed = JSON.parse(details) as Record<string, unknown>;
    return Object.entries(parsed)
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : String(value)}`)
      .join(" · ");
  } catch {
    return details;
  }
}

const humanize = (value: string) => value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ");

/** FR-09 / NFR-07: read-only audit log with filters and CSV export (SECURITY_ADMIN). */
export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requirePermission("audit:view");
  const params = await searchParams;
  const filters = auditFilterSchema.parse(params);
  const [entries, users] = await Promise.all([
    listAudit(auditFiltersToQuery(filters), PAGE_SIZE),
    listUsers(),
  ]);

  const query = new URLSearchParams();
  if (filters.action) query.set("action", filters.action);
  if (filters.entityType) query.set("entityType", filters.entityType);
  if (filters.actorId) query.set("actorId", filters.actorId);
  if (filters.from) query.set("from", formatDate(filters.from));
  if (filters.to) query.set("to", formatDate(filters.to));
  const exportHref = `/admin/audit/export${query.size ? `?${query.toString()}` : ""}`;

  return (
    <>
      <PageHeader
        title="Audit log"
        icon="audit"
        description="Every state-changing action, with who did it and when. Entries cannot be edited or deleted."
        actions={
          <a href={exportHref} className="btn-primary" download>
            <Icon name="download" className="h-4 w-4" />
            Export CSV
          </a>
        }
      />

      <form
        className="card mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
        role="search"
        aria-label="Filter audit log"
      >
        <div className="lg:col-span-2">
          <label htmlFor="a-action" className="label">
            Action
          </label>
          <select id="a-action" name="action" defaultValue={filters.action ?? ""} className="input">
            <option value="">All actions</option>
            {AUDIT_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {humanize(a)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="a-entity" className="label">
            Entity
          </label>
          <select id="a-entity" name="entityType" defaultValue={filters.entityType ?? ""} className="input">
            <option value="">All entities</option>
            {ENTITY_TYPES.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="a-actor" className="label">
            Actor
          </label>
          <select id="a-actor" name="actorId" defaultValue={filters.actorId ?? ""} className="input">
            <option value="">Everyone</option>
            <option value="system">System (automation)</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="a-from" className="label">
            From
          </label>
          <input
            id="a-from"
            name="from"
            type="date"
            defaultValue={filters.from ? formatDate(filters.from) : ""}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="a-to" className="label">
            To
          </label>
          <input
            id="a-to"
            name="to"
            type="date"
            defaultValue={filters.to ? formatDate(filters.to) : ""}
            className="input"
          />
        </div>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-6">
          <button type="submit" className="btn-secondary">
            Apply filters
          </button>
          <Link href="/admin/audit" className="btn-secondary">
            Clear
          </Link>
        </div>
      </form>

      <p className="mb-2 text-sm text-slate-700">
        Showing the {entries.length === PAGE_SIZE ? `latest ${PAGE_SIZE}` : entries.length} entries (newest
        first). The CSV export includes all matching entries.
      </p>
      {entries.length === 0 ? (
        <EmptyState>No audit entries match these filters.</EmptyState>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <caption className="sr-only">Audit log entries</caption>
            <thead>
              <tr>
                <th scope="col">Timestamp</th>
                <th scope="col">Actor</th>
                <th scope="col">Action</th>
                <th scope="col">Entity</th>
                <th scope="col">Details</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id} data-testid="audit-row">
                  <td className="whitespace-nowrap">{formatDateTime(entry.timestamp)}</td>
                  <td>{entry.actor?.name ?? <span className="italic text-slate-700">System</span>}</td>
                  <td className="whitespace-nowrap font-medium">{entry.action}</td>
                  <td className="text-xs">
                    {entry.entityType}
                    <span className="block text-slate-600">{entry.entityId}</span>
                  </td>
                  <td className="max-w-md break-words text-xs text-slate-700">
                    {formatDetails(entry.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
