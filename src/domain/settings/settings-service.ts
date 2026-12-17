import { DomainError } from "@/lib/errors";
import { ORPHAN_THRESHOLD_KEY, parseThreshold } from "../alerts/orphans";
import { recordAudit } from "../audit/record";
import type { DomainDeps, Store } from "../ports";

export async function getOrphanThreshold(store: Store): Promise<number> {
  return parseThreshold(await store.settings.get(ORPHAN_THRESHOLD_KEY));
}

/** FR-08: SECURITY_ADMIN configures N, the days after the end date before a revoke is orphaned. */
export async function updateOrphanThreshold(
  deps: DomainDeps,
  actorId: string,
  days: number,
): Promise<number> {
  if (!Number.isInteger(days) || days < 0 || days > 365) {
    throw new DomainError("The threshold must be a whole number between 0 and 365");
  }
  return deps.uow.run(async (store) => {
    const previous = await getOrphanThreshold(store);
    await store.settings.set(ORPHAN_THRESHOLD_KEY, String(days));
    await recordAudit(
      store,
      {
        actorId,
        action: "SETTING_UPDATED",
        entityType: "Setting",
        entityId: ORPHAN_THRESHOLD_KEY,
        details: { from: previous, to: days },
      },
      deps.now(),
    );
    return days;
  });
}
