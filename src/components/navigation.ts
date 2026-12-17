import { can, type Permission } from "@/domain/rbac/permissions";
import type { Role } from "@/domain/types";

export interface NavItem {
  href: string;
  label: string;
  permission: Permission;
  section: "main" | "admin";
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", permission: "dashboard:view", section: "main" },
  { href: "/employees", label: "Employees", permission: "employees:view", section: "main" },
  { href: "/tasks", label: "Task queue", permission: "tasks:view", section: "main" },
  { href: "/admin/systems", label: "Systems", permission: "systems:manage", section: "admin" },
  { href: "/admin/templates", label: "Role templates", permission: "templates:manage", section: "admin" },
  { href: "/admin/audit", label: "Audit log", permission: "audit:view", section: "admin" },
  { href: "/admin/settings", label: "Settings", permission: "settings:manage", section: "admin" },
];

/** The sidebar only shows what the role can access (the server also enforces it on every page). */
export function navItemsFor(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => can(role, item.permission));
}
