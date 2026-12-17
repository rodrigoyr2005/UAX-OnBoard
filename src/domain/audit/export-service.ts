import type { DomainDeps } from "../ports";
import { toAuditCsv, type AuditCsvRow } from "./csv";
import type { AuditDetails } from "./events";
import { recordAudit } from "./record";

/** FR-09: builds the CSV export and records who exported what (the export itself is audited). */
export async function exportAuditCsv(
  deps: Pick<DomainDeps, "uow" | "now">,
  actorId: string,
  rows: readonly AuditCsvRow[],
  filters: AuditDetails,
): Promise<string> {
  const csv = toAuditCsv(rows);
  await deps.uow.run((store) =>
    recordAudit(
      store,
      {
        actorId,
        action: "AUDIT_EXPORTED",
        entityType: "AuditLog",
        entityId: "export",
        details: { ...filters, rows: rows.length },
      },
      deps.now(),
    ),
  );
  return csv;
}
