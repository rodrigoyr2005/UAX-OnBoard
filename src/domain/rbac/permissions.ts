import type { Role } from "../types";

/** Every protected capability of the application (FR-01, NFR-01). */
export const PERMISSIONS = [
  "dashboard:view",
  "employees:view",
  "employees:create",
  "employees:update",
  "employees:offboard",
  "tasks:view",
  "tasks:update",
  "systems:manage",
  "templates:manage",
  "settings:manage",
  "audit:view",
  "alerts:view",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const HR_PERMISSIONS: readonly Permission[] = [
  "dashboard:view",
  "employees:view",
  "employees:create",
  "employees:update",
  "employees:offboard",
];

const IT_PERMISSIONS: readonly Permission[] = ["dashboard:view", "tasks:view", "tasks:update"];

/** Role → permissions. SECURITY_ADMIN can do everything HR and IT can, plus administration. */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  HR: HR_PERMISSIONS,
  IT: IT_PERMISSIONS,
  SECURITY_ADMIN: PERMISSIONS,
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export const ROLE_LABELS: Record<Role, string> = {
  HR: "HR",
  IT: "IT",
  SECURITY_ADMIN: "Security admin",
};
