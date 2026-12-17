import { PrismaClient } from "@prisma/client";
import type { DomainDeps } from "@/domain/ports";
import { prismaUnitOfWork } from "@/infra/db/unit-of-work";
import { MockGitHubConnector } from "@/infra/github/mock-connector";

/** Prisma client bound to prisma/test.db (created by global-setup.ts). */
export const prisma = new PrismaClient({ datasourceUrl: "file:./test.db" });

export function integrationDeps(now = new Date()): DomainDeps {
  return { uow: prismaUnitOfWork(prisma), connector: new MockGitHubConnector(), now: () => now };
}

let counter = 0;
export function uniqueSuffix(): string {
  counter += 1;
  return `${Date.now().toString(36)}-${counter}`;
}

/** Creates users, systems and a Developer-like template with unique names. */
export async function seedCatalog() {
  const s = uniqueSuffix();
  const it = await prisma.user.create({
    data: { name: "IT", email: `it-${s}@onboard.test`, passwordHash: "x", role: "IT" },
  });
  const hr = await prisma.user.create({
    data: { name: "HR", email: `hr-${s}@onboard.test`, passwordHash: "x", role: "HR" },
  });
  const email = await prisma.system.create({ data: { name: `Email ${s}`, type: "MANUAL" } });
  const vpn = await prisma.system.create({ data: { name: `VPN ${s}`, type: "MANUAL" } });
  const github = await prisma.system.create({ data: { name: `GitHub ${s}`, type: "AUTOMATED_GITHUB" } });
  const template = await prisma.roleTemplate.create({
    data: {
      name: `Developer ${s}`,
      systems: { connect: [{ id: email.id }, { id: vpn.id }, { id: github.id }] },
    },
  });
  return { s, it, hr, email, vpn, github, template };
}
