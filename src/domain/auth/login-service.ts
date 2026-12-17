import { recordAudit } from "../audit/record";
import type { UnitOfWork } from "../ports";
import type { UserRecord } from "../types";

export interface AuthDeps {
  uow: UnitOfWork;
  verifyPassword: (plain: string, hash: string) => Promise<boolean>;
  now: () => Date;
}

/** Same message for unknown email and wrong password, to avoid account enumeration. */
export const INVALID_CREDENTIALS = "Invalid email or password";

/** FR-01: checks the credentials of an active user. Successful and failed attempts are audited. */
export async function authenticate(
  deps: AuthDeps,
  email: string,
  password: string,
): Promise<{ ok: true; user: UserRecord } | { ok: false; error: string }> {
  const normalised = email.trim().toLowerCase();
  return deps.uow.run(async (store) => {
    const user = await store.users.findByEmail(normalised);
    const valid = user !== null && user.active && (await deps.verifyPassword(password, user.passwordHash));
    if (!user || !valid) {
      await recordAudit(
        store,
        {
          actorId: null,
          action: "LOGIN_FAILED",
          entityType: "User",
          entityId: user?.id ?? "unknown",
          details: { email: normalised },
        },
        deps.now(),
      );
      return { ok: false, error: INVALID_CREDENTIALS };
    }
    await recordAudit(
      store,
      { actorId: user.id, action: "LOGIN_SUCCEEDED", entityType: "User", entityId: user.id },
      deps.now(),
    );
    return { ok: true, user };
  });
}

export async function recordLogout(deps: Pick<AuthDeps, "uow" | "now">, userId: string): Promise<void> {
  await deps.uow.run((store) =>
    recordAudit(
      store,
      { actorId: userId, action: "LOGGED_OUT", entityType: "User", entityId: userId },
      deps.now(),
    ),
  );
}
