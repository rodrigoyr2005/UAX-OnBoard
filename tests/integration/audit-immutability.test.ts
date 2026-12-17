import { afterAll, describe, expect, it } from "vitest";
import { auditRepository } from "@/infra/db/repositories";
import { buildAuditEvent } from "@/domain/audit/events";
import { prisma } from "./helpers";

afterAll(() => prisma.$disconnect());

describe("NFR-07 audit log is insert-only at the database level", () => {
  it("the Prisma audit repository only offers append", () => {
    expect(Object.keys(auditRepository(prisma))).toEqual(["append"]);
  });

  it("appends entries, and the SQLite triggers reject UPDATE and DELETE", async () => {
    await auditRepository(prisma).append(
      buildAuditEvent(
        { actorId: null, action: "SETTING_UPDATED", entityType: "Setting", entityId: "nfr07" },
        new Date(),
      ),
    );
    const entry = await prisma.auditLog.findFirstOrThrow({ where: { entityId: "nfr07" } });

    // Prisma reports the trigger's RAISE(ABORT) as a constraint violation; raw SQL shows the trigger message.
    await expect(
      prisma.auditLog.update({ where: { id: entry.id }, data: { action: "TAMPERED" } }),
    ).rejects.toThrow();
    await expect(prisma.auditLog.delete({ where: { id: entry.id } })).rejects.toThrow();
    await expect(prisma.$executeRawUnsafe(`UPDATE "AuditLog" SET "action" = 'X'`)).rejects.toThrow(
      /insert-only/,
    );
    await expect(prisma.$executeRawUnsafe(`DELETE FROM "AuditLog"`)).rejects.toThrow(/insert-only/);

    const after = await prisma.auditLog.findUniqueOrThrow({ where: { id: entry.id } });
    expect(after.action).toBe("SETTING_UPDATED");
  });
});
