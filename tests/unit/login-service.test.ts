import { describe, expect, it } from "vitest";
import { authenticate, INVALID_CREDENTIALS, recordLogout } from "@/domain/auth/login-service";
import { MemoryStore, NOW } from "../helpers/memory-store";

function setup() {
  const store = new MemoryStore();
  store.usersData.push(
    {
      id: "u1",
      name: "HR",
      email: "hr@onboard.local",
      passwordHash: "hash:Demo1234!",
      role: "HR",
      active: true,
    },
    {
      id: "u2",
      name: "Old",
      email: "old@onboard.local",
      passwordHash: "hash:Demo1234!",
      role: "IT",
      active: false,
    },
  );
  const deps = {
    uow: { run: <T>(work: (s: MemoryStore) => Promise<T>) => work(store) },
    verifyPassword: async (plain: string, hash: string) => hash === `hash:${plain}`,
    now: () => NOW,
  };
  return { store, deps };
}

describe("FR-01 login with email and password", () => {
  it("authenticates an active user (email is case-insensitive) and audits it", async () => {
    const { store, deps } = setup();
    const result = await authenticate(deps, "  HR@onboard.local ", "Demo1234!");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.user.role).toBe("HR");
    expect(store.actions()).toEqual(["LOGIN_SUCCEEDED"]);
  });

  it("rejects a wrong password with a generic message", async () => {
    const { store, deps } = setup();
    const result = await authenticate(deps, "hr@onboard.local", "wrong");
    expect(result).toEqual({ ok: false, error: INVALID_CREDENTIALS });
    expect(store.actions()).toEqual(["LOGIN_FAILED"]);
  });

  it("rejects unknown emails with the same message (no account enumeration)", async () => {
    const { deps } = setup();
    expect(await authenticate(deps, "nobody@onboard.local", "Demo1234!")).toEqual({
      ok: false,
      error: INVALID_CREDENTIALS,
    });
  });

  it("rejects deactivated users", async () => {
    const { deps } = setup();
    expect((await authenticate(deps, "old@onboard.local", "Demo1234!")).ok).toBe(false);
  });

  it("audits logout", async () => {
    const { store, deps } = setup();
    await recordLogout(deps, "u1");
    expect(store.auditData[0]).toMatchObject({ action: "LOGGED_OUT", actorId: "u1", entityId: "u1" });
  });
});
