import type { Store } from "../ports";
import { buildAuditEvent, type AuditEventInput } from "./events";

/** Appends an audit entry using the repositories of the current transaction. */
export async function recordAudit(store: Store, input: AuditEventInput, now: Date): Promise<void> {
  await store.audit.append(buildAuditEvent(input, now));
}
