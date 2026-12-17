"use server";

import { runAction } from "@/app/action-utils";
import type { ActionState } from "@/components/FormMessage";
import { updateOrphanThreshold } from "@/domain/settings/settings-service";
import { DomainError } from "@/lib/errors";
import { firstIssue, thresholdSchema } from "@/lib/validation";

/** FR-08: configure N (days after the end date before an open revoke is an orphaned access). */
export async function updateSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  return runAction(
    "settings:manage",
    async (user, deps) => {
      const parsed = thresholdSchema.safeParse({ orphanThresholdDays: formData.get("orphanThresholdDays") });
      if (!parsed.success) throw new DomainError(firstIssue(parsed.error));
      const days = await updateOrphanThreshold(deps, user.id, parsed.data.orphanThresholdDays);
      return `Orphaned access threshold set to ${days} days`;
    },
    ["/admin/settings", "/dashboard", "/tasks"],
  );
}
