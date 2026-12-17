"use server";

import { runAction } from "@/app/action-utils";
import type { ActionState } from "@/components/FormMessage";
import { createTemplate, updateTemplate } from "@/domain/catalog/catalog-service";
import { DomainError } from "@/lib/errors";
import { firstIssue, templateSchema } from "@/lib/validation";

function parseTemplate(formData: FormData) {
  const parsed = templateSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    systemIds: formData.getAll("systemIds").map(String),
  });
  if (!parsed.success) throw new DomainError(firstIssue(parsed.error));
  return parsed.data;
}

/** FR-03 */
export async function createTemplateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(
    "templates:manage",
    async (user, deps) => {
      const template = await createTemplate(deps, user.id, parseTemplate(formData));
      return `Role template "${template.name}" created with ${template.systems.length} systems`;
    },
    ["/admin/templates", "/employees/new"],
  );
}

/** FR-03 */
export async function updateTemplateAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(
    "templates:manage",
    async (user, deps) => {
      const template = await updateTemplate(
        deps,
        user.id,
        String(formData.get("id") ?? ""),
        parseTemplate(formData),
      );
      return `Role template "${template.name}" updated`;
    },
    ["/admin/templates", "/employees/new"],
  );
}
