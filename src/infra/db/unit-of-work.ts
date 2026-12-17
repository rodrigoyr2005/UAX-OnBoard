import type { PrismaClient } from "@prisma/client";
import type { UnitOfWork } from "@/domain/ports";
import { createStore } from "./repositories";

/** UnitOfWork backed by a Prisma interactive transaction. */
export function prismaUnitOfWork(client: PrismaClient): UnitOfWork {
  return {
    run: (work) => client.$transaction((tx) => work(createStore(tx))),
  };
}
