import { DomainError, NotFoundError } from "@/lib/errors";
import { recordAudit } from "../audit/record";
import type { DomainDeps, SystemInput, TemplateInput } from "../ports";
import type { SystemRecord, TemplateRecord } from "../types";

/** FR-02: SECURITY_ADMIN creates a system. Names are unique (case-insensitive check). */
export async function createSystem(
  deps: DomainDeps,
  actorId: string,
  input: SystemInput,
): Promise<SystemRecord> {
  return deps.uow.run(async (store) => {
    if (await store.systems.findByName(input.name))
      throw new DomainError("A system with this name already exists");
    const system = await store.systems.create(input);
    await recordAudit(
      store,
      {
        actorId,
        action: "SYSTEM_CREATED",
        entityType: "System",
        entityId: system.id,
        details: { name: system.name, type: system.type },
      },
      deps.now(),
    );
    return system;
  });
}

/** FR-02: SECURITY_ADMIN edits a system. */
export async function updateSystem(
  deps: DomainDeps,
  actorId: string,
  systemId: string,
  input: SystemInput,
): Promise<SystemRecord> {
  return deps.uow.run(async (store) => {
    const current = await store.systems.findById(systemId);
    if (!current) throw new NotFoundError("System");
    const sameName = await store.systems.findByName(input.name);
    if (sameName && sameName.id !== systemId) throw new DomainError("A system with this name already exists");
    const previous = { name: current.name, type: current.type };
    const system = await store.systems.update(systemId, input);
    await recordAudit(
      store,
      {
        actorId,
        action: "SYSTEM_UPDATED",
        entityType: "System",
        entityId: systemId,
        details: {
          name: system.name,
          type: system.type,
          previousName: previous.name,
          previousType: previous.type,
        },
      },
      deps.now(),
    );
    return system;
  });
}

/** FR-02: SECURITY_ADMIN deactivates (or reactivates) a system. Inactive systems get no new tasks. */
export async function setSystemActive(
  deps: DomainDeps,
  actorId: string,
  systemId: string,
  active: boolean,
): Promise<SystemRecord> {
  return deps.uow.run(async (store) => {
    const current = await store.systems.findById(systemId);
    if (!current) throw new NotFoundError("System");
    if (current.active === active) return current;
    const system = await store.systems.setActive(systemId, active);
    await recordAudit(
      store,
      {
        actorId,
        action: active ? "SYSTEM_REACTIVATED" : "SYSTEM_DEACTIVATED",
        entityType: "System",
        entityId: systemId,
        details: { name: system.name },
      },
      deps.now(),
    );
    return system;
  });
}

async function assertSystemsExist(deps: DomainDeps, systemIds: readonly string[]): Promise<string[]> {
  return deps.uow.run(async (store) => {
    const names: string[] = [];
    for (const id of systemIds) {
      const system = await store.systems.findById(id);
      if (!system) throw new NotFoundError("System");
      names.push(system.name);
    }
    return names;
  });
}

/** FR-03: SECURITY_ADMIN creates a role template with the systems a job role needs. */
export async function createTemplate(
  deps: DomainDeps,
  actorId: string,
  input: TemplateInput,
): Promise<TemplateRecord> {
  const systemNames = await assertSystemsExist(deps, input.systemIds);
  return deps.uow.run(async (store) => {
    if (await store.templates.findByName(input.name))
      throw new DomainError("A role template with this name already exists");
    const template = await store.templates.create(input);
    await recordAudit(
      store,
      {
        actorId,
        action: "TEMPLATE_CREATED",
        entityType: "RoleTemplate",
        entityId: template.id,
        details: { name: template.name, systems: systemNames },
      },
      deps.now(),
    );
    return template;
  });
}

/** FR-03: SECURITY_ADMIN edits a role template. Existing employees keep their tasks. */
export async function updateTemplate(
  deps: DomainDeps,
  actorId: string,
  templateId: string,
  input: TemplateInput,
): Promise<TemplateRecord> {
  const systemNames = await assertSystemsExist(deps, input.systemIds);
  return deps.uow.run(async (store) => {
    const current = await store.templates.findById(templateId);
    if (!current) throw new NotFoundError("Role template");
    const sameName = await store.templates.findByName(input.name);
    if (sameName && sameName.id !== templateId)
      throw new DomainError("A role template with this name already exists");
    const previousSystems = current.systems.map((s) => s.name);
    const template = await store.templates.update(templateId, input);
    await recordAudit(
      store,
      {
        actorId,
        action: "TEMPLATE_UPDATED",
        entityType: "RoleTemplate",
        entityId: templateId,
        details: { name: template.name, systems: systemNames, previousSystems },
      },
      deps.now(),
    );
    return template;
  });
}
