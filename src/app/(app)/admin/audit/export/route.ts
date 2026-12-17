import { exportAuditCsv } from "@/domain/audit/export-service";
import { domainDeps } from "@/infra/container";
import { listAudit } from "@/infra/db/queries";
import { authorize } from "@/infra/session/session";
import { formatDate } from "@/lib/dates";
import { auditFilterSchema, auditFiltersToQuery } from "@/lib/validation";

const MAX_EXPORT_ROWS = 10_000;

/** FR-09: CSV export of the (filtered) audit log. SECURITY_ADMIN only, enforced server-side. */
export async function GET(request: Request): Promise<Response> {
  let actorId: string;
  try {
    actorId = (await authorize("audit:view")).id;
  } catch {
    return new Response("Forbidden", { status: 403 });
  }

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const filters = auditFilterSchema.parse(params);
  const entries = await listAudit(auditFiltersToQuery(filters), MAX_EXPORT_ROWS);
  const csv = await exportAuditCsv(
    domainDeps(),
    actorId,
    entries.map((entry) => ({
      timestamp: entry.timestamp,
      actor: entry.actor ? `${entry.actor.name} <${entry.actor.email}>` : "System",
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      details: entry.details,
    })),
    {
      action: filters.action ?? null,
      entityType: filters.entityType ?? null,
      actorId: filters.actorId ?? null,
      from: filters.from ? formatDate(filters.from) : null,
      to: filters.to ? formatDate(filters.to) : null,
    },
  );

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="onboard-audit-${formatDate(new Date())}.csv"`,
      "cache-control": "no-store",
    },
  });
}
