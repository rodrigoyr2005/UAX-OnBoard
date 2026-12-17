import "server-only";
import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/FormMessage";
import type { Permission } from "@/domain/rbac/permissions";
import { domainDeps } from "@/infra/container";
import type { DomainDeps } from "@/domain/ports";
import { authorize, type CurrentUser } from "@/infra/session/session";
import { toUserMessage } from "@/lib/errors";

/**
 * Wraps every server action: checks the permission on the server (NFR-01), runs the domain
 * operation, revalidates the affected pages and turns errors into safe user messages.
 */
export async function runAction(
  permission: Permission,
  work: (user: CurrentUser, deps: DomainDeps) => Promise<string>,
  pathsToRevalidate: string[],
): Promise<ActionState> {
  try {
    const user = await authorize(permission);
    const message = await work(user, domainDeps());
    for (const path of pathsToRevalidate) revalidatePath(path);
    return { ok: true, message };
  } catch (error) {
    if (!(error instanceof Error) || !("name" in error) || !/Domain|NotFound|Forbidden/.test(error.name)) {
      console.error("Server action failed", error instanceof Error ? error.message : error);
    }
    return { ok: false, message: toUserMessage(error) };
  }
}
