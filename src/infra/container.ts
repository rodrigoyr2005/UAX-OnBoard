import "server-only";
import bcrypt from "bcryptjs";
import type { AuthDeps } from "@/domain/auth/login-service";
import type { DomainDeps } from "@/domain/ports";
import { prisma } from "./db/client";
import { prismaUnitOfWork } from "./db/unit-of-work";
import { createAccessConnector } from "./github";

/** Composition root: wires the domain to Prisma and the configured AccessConnector. */
export function domainDeps(): DomainDeps {
  return { uow: prismaUnitOfWork(prisma), connector: createAccessConnector(), now: () => new Date() };
}

export function authDeps(): AuthDeps {
  return {
    uow: prismaUnitOfWork(prisma),
    verifyPassword: (plain, hash) => bcrypt.compare(plain, hash),
    now: () => new Date(),
  };
}
