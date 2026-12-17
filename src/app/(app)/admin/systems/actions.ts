"use server";

import { runAction } from "@/app/action-utils";
import type { ActionState } from "@/components/FormMessage";
import { createSystem, setSystemActive, updateSystem } from "@/domain/catalog/catalog-service";
import { DomainError } from "@/lib/errors";
import { firstIssue, systemSchema } from "@/lib/validation";

function parseSystem(formData: FormData) {
  const parsed = systemSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    type: formData.get("type"),
  });
  if (!parsed.success) throw new DomainError(firstIssue(parsed.error));
  return parsed.data;
}

/** FR-02 */
export async function createSystemAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(
    "systems:manage",
    async (user, deps) => {
      const system = await createSystem(deps, user.id, parseSystem(formData));
      return `System "${system.name}" created`;
    },
    ["/admin/systems", "/admin/templates"],
  );
}

/** FR-02 */
export async function updateSystemAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(
    "systems:manage",
    async (user, deps) => {
      const system = await updateSystem(
        deps,
        user.id,
        String(formData.get("id") ?? ""),
        parseSystem(formData),
      );
      return `System "${system.name}" updated`;
    },
    ["/admin/systems", "/admin/templates"],
  );
}

/** FR-02: deactivate / reactivate */
export async function toggleSystemAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(
    "systems:manage",
    async (user, deps) => {
      const active = formData.get("active") === "true";
      const system = await setSystemActive(deps, user.id, String(formData.get("id") ?? ""), active);
      return `System "${system.name}" ${active ? "reactivated" : "deactivated"}`;
    },
    ["/admin/systems", "/admin/templates"],
  );
}
