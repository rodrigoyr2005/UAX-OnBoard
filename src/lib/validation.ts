import { z } from "zod";
import { ROLES, SYSTEM_TYPES } from "@/domain/types";
import { AUDIT_ACTIONS, ENTITY_TYPES } from "@/domain/audit/events";
import { addDays, parseDateOnly } from "./dates";

/** GitHub usernames: alphanumeric or single hyphens, cannot start/end with a hyphen, max 39 chars. */
export const GITHUB_USERNAME = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export function isValidGithubUsername(value: string): boolean {
  return GITHUB_USERNAME.test(value);
}

const dateOnly = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const date = parseDateOnly(value);
    if (!date) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date (YYYY-MM-DD)" });
      return z.NEVER;
    }
    return date;
  });

const optionalText = (max: number) => z.string().trim().max(max).optional().default("");

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password").max(200),
});

export const systemSchema = z.object({
  name: z.string().trim().min(2, "Name must have at least 2 characters").max(60),
  description: optionalText(200),
  type: z.enum(SYSTEM_TYPES),
});

export const templateSchema = z.object({
  name: z.string().trim().min(2, "Name must have at least 2 characters").max(60),
  description: optionalText(200),
  systemIds: z.array(z.string().min(1)).max(50),
});

const githubUsernameField = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine((value) => value === "" || isValidGithubUsername(value), "Enter a valid GitHub username")
  .transform((value) => (value === "" ? null : value));

export const employeeSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the full name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  department: z.string().trim().min(2, "Enter the department").max(60),
  roleTemplateId: z.string().min(1, "Choose a role template"),
  startDate: dateOnly,
  githubUsername: githubUsernameField,
});

export const githubUsernameSchema = z.object({
  employeeId: z.string().min(1),
  githubUsername: githubUsernameField,
});

export const offboardSchema = z.object({
  employeeId: z.string().min(1),
  endDate: dateOnly,
});

export const taskActionSchema = z.object({
  taskId: z.string().min(1),
  note: z.string().max(500).optional().default(""),
});

export const thresholdSchema = z.object({
  orphanThresholdDays: z.coerce.number().int("Enter a whole number").min(0).max(365),
});

export const roleSchema = z.enum(ROLES);

/** First validation message of a failed parse, for showing next to a form. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}

const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? (parseDateOnly(value) ?? undefined) : undefined));

/** FR-09: audit log filters from the query string. Unknown values are ignored, never trusted. */
export const auditFilterSchema = z.object({
  action: z.enum(AUDIT_ACTIONS).optional().catch(undefined),
  entityType: z.enum(ENTITY_TYPES).optional().catch(undefined),
  actorId: z.string().trim().max(40).optional().catch(undefined),
  from: optionalDate.catch(undefined),
  to: optionalDate.catch(undefined),
});

export type ParsedAuditFilters = z.infer<typeof auditFilterSchema>;

/** Converts the parsed filters to a query (the "to" date is inclusive). */
export function auditFiltersToQuery(filters: ParsedAuditFilters) {
  return {
    action: filters.action,
    entityType: filters.entityType,
    actorId: filters.actorId || undefined,
    from: filters.from,
    to: filters.to ? addDays(filters.to, 1) : undefined,
  };
}
