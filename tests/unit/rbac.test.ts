import { describe, expect, it } from "vitest";
import { navItemsFor } from "@/components/navigation";
import { can, PERMISSIONS, ROLE_PERMISSIONS } from "@/domain/rbac/permissions";
import { ROLES } from "@/domain/types";

describe("FR-01 / NFR-01 role-based access control", () => {
  it("gives every role access to the dashboard", () => {
    for (const role of ROLES) expect(can(role, "dashboard:view")).toBe(true);
  });

  it("lets HR manage employees but not tasks or administration", () => {
    expect(can("HR", "employees:create")).toBe(true);
    expect(can("HR", "employees:update")).toBe(true);
    expect(can("HR", "employees:offboard")).toBe(true);
    expect(can("HR", "tasks:update")).toBe(false);
    expect(can("HR", "systems:manage")).toBe(false);
    expect(can("HR", "audit:view")).toBe(false);
  });

  it("lets IT work the task queue but not register employees or administer", () => {
    expect(can("IT", "tasks:view")).toBe(true);
    expect(can("IT", "tasks:update")).toBe(true);
    expect(can("IT", "employees:create")).toBe(false);
    expect(can("IT", "employees:update")).toBe(false);
    expect(can("IT", "templates:manage")).toBe(false);
    expect(can("IT", "alerts:view")).toBe(false);
  });

  it("gives SECURITY_ADMIN every permission", () => {
    for (const permission of PERMISSIONS) expect(can("SECURITY_ADMIN", permission)).toBe(true);
    expect(ROLE_PERMISSIONS.SECURITY_ADMIN).toHaveLength(PERMISSIONS.length);
  });

  it("shows in the sidebar only the pages the role can open", () => {
    expect(navItemsFor("HR").map((i) => i.href)).toEqual(["/dashboard", "/employees"]);
    expect(navItemsFor("IT").map((i) => i.href)).toEqual(["/dashboard", "/tasks"]);
    expect(navItemsFor("SECURITY_ADMIN").map((i) => i.href)).toContain("/admin/audit");
  });
});
