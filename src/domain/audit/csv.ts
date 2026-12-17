export interface AuditCsvRow {
  timestamp: Date;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
}

const HEADER = ["timestamp", "actor", "action", "entityType", "entityId", "details"];

/** Escapes a CSV cell (RFC 4180) and neutralises spreadsheet formula injection. */
export function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** FR-09: serialises audit entries to CSV. */
export function toAuditCsv(rows: readonly AuditCsvRow[]): string {
  const lines = rows.map((row) =>
    [row.timestamp.toISOString(), row.actor, row.action, row.entityType, row.entityId, row.details]
      .map(escapeCsvCell)
      .join(","),
  );
  return [HEADER.join(","), ...lines].join("\r\n") + "\r\n";
}
