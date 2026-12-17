import { z } from "zod";
import { ROLES, SYSTEM_TYPES } from "@/domain/types";
import { parseDateOnly } from "./dates";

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

export const employeeSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the full name").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  department: z.string().trim().min(2, "Enter the department").max(60),
  roleTemplateId: z.string().min(1, "Choose a role template"),
  startDate: dateOnly,
  githubUsername: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((value) => value === "" || isValidGithubUsername(value), "Enter a valid GitHub username")
    .transform((value) => (value === "" ? null : value)),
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
