/** FR-09: every state-changing action produces one of these audit actions. */
export const AUDIT_ACTIONS = [
  "LOGIN_SUCCEEDED",
  "LOGIN_FAILED",
  "LOGGED_OUT",
  "SYSTEM_CREATED",
  "SYSTEM_UPDATED",
  "SYSTEM_DEACTIVATED",
  "SYSTEM_REACTIVATED",
  "TEMPLATE_CREATED",
  "TEMPLATE_UPDATED",
  "EMPLOYEE_CREATED",
  "EMPLOYEE_UPDATED",
  "OFFBOARDING_STARTED",
  "GRANT_TASKS_CANCELLED",
  "EMPLOYEE_STATUS_CHANGED",
  "TASK_COMPLETED",
  "TASK_FAILED",
  "TASK_RETRY_REQUESTED",
  "TASK_AUTOMATION_SUCCEEDED",
  "TASK_AUTOMATION_FAILED",
  "SETTING_UPDATED",
  "AUDIT_EXPORTED",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const ENTITY_TYPES = [
  "User",
  "System",
  "RoleTemplate",
  "Employee",
  "AccessTask",
  "Setting",
  "AuditLog",
] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export type AuditDetails = Record<string, string | number | boolean | null | string[]>;

export interface AuditEventInput {
  actorId: string | null;
  action: AuditAction;
  entityType: EntityType;
  entityId: string;
  details?: AuditDetails;
}

/** Event ready to be appended to the insert-only audit log. */
export interface AuditEvent {
  timestamp: Date;
  actorId: string | null;
  action: AuditAction;
  entityType: EntityType;
  entityId: string;
  details: string;
}

const SECRET_KEYS = /token|password|secret/i;

/** Builds an audit event. Keys that look like secrets are redacted so they never reach the log. */
export function buildAuditEvent(input: AuditEventInput, now: Date): AuditEvent {
  const details: AuditDetails = {};
  for (const [key, value] of Object.entries(input.details ?? {})) {
    details[key] = SECRET_KEYS.test(key) ? "[redacted]" : value;
  }
  return {
    timestamp: now,
    actorId: input.actorId,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    details: JSON.stringify(details),
  };
}
