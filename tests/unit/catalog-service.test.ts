import { describe, expect, it } from "vitest";
import {
  createSystem,
  createTemplate,
  setSystemActive,
  updateSystem,
  updateTemplate,
} from "@/domain/catalog/catalog-service";
import { createDeps, seedCatalog } from "../helpers/memory-store";

describe("FR-02 systems catalog", () => {
  it("creates a system and records an audit entry", async () => {
    const { store, deps } = createDeps();
    const system = await createSystem(deps, "admin", {
      name: "Figma",
      description: "Design",
      type: "MANUAL",
    });
    expect(system).toMatchObject({ name: "Figma", type: "MANUAL", active: true });
    expect(store.auditData[0]).toMatchObject({
      action: "SYSTEM_CREATED",
      actorId: "admin",
      entityId: system.id,
    });
  });

  it("rejects duplicated names regardless of case", async () => {
    const { deps } = createDeps();
    await createSystem(deps, "admin", { name: "Figma", description: "", type: "MANUAL" });
    await expect(
      createSystem(deps, "admin", { name: "figma", description: "", type: "MANUAL" }),
    ).rejects.toThrow("already exists");
  });

  it("edits a system and keeps the previous values in the audit details", async () => {
    const { store, deps } = createDeps();
    const { vpn, slack } = await seedCatalog(store);
    const updated = await updateSystem(deps, "admin", vpn.id, {
      name: "Corporate VPN",
      description: "",
      type: "MANUAL",
    });
    expect(updated.name).toBe("Corporate VPN");
    expect(JSON.parse(store.auditData.at(-1)!.details)).toMatchObject({ previousName: "VPN" });
    await expect(
      updateSystem(deps, "admin", vpn.id, { name: slack.name, description: "", type: "MANUAL" }),
    ).rejects.toThrow();
    await expect(
      updateSystem(deps, "admin", "missing", { name: "X1", description: "", type: "MANUAL" }),
    ).rejects.toThrow("System not found");
  });

  it("deactivates and reactivates a system (no-op when unchanged)", async () => {
    const { store, deps } = createDeps();
    const { vpn } = await seedCatalog(store);
    expect((await setSystemActive(deps, "admin", vpn.id, false)).active).toBe(false);
    expect((await setSystemActive(deps, "admin", vpn.id, false)).active).toBe(false);
    expect((await setSystemActive(deps, "admin", vpn.id, true)).active).toBe(true);
    expect(store.actions()).toEqual(["SYSTEM_DEACTIVATED", "SYSTEM_REACTIVATED"]);
    await expect(setSystemActive(deps, "admin", "missing", true)).rejects.toThrow();
  });
});

describe("FR-03 role templates", () => {
  it("creates a template with the systems a job role needs", async () => {
    const { store, deps } = createDeps();
    const { email, slack } = await seedCatalog(store);
    const template = await createTemplate(deps, "admin", {
      name: "Sales",
      description: "",
      systemIds: [email.id, slack.id],
    });
    expect(template.systems.map((s) => s.name)).toEqual(["Email", "Slack"]);
    expect(store.auditData.at(-1)).toMatchObject({ action: "TEMPLATE_CREATED" });
  });

  it("rejects duplicated template names and unknown systems", async () => {
    const { store, deps } = createDeps();
    await seedCatalog(store);
    await expect(
      createTemplate(deps, "admin", { name: "developer", description: "", systemIds: [] }),
    ).rejects.toThrow();
    await expect(
      createTemplate(deps, "admin", { name: "Ops", description: "", systemIds: ["nope"] }),
    ).rejects.toThrow("System not found");
  });

  it("edits the systems of a template", async () => {
    const { store, deps } = createDeps();
    const { developer, email } = await seedCatalog(store);
    const updated = await updateTemplate(deps, "admin", developer.id, {
      name: "Developer",
      description: "Eng",
      systemIds: [email.id],
    });
    expect(updated.systems).toHaveLength(1);
    expect(JSON.parse(store.auditData.at(-1)!.details).previousSystems).toHaveLength(4);
    await expect(
      updateTemplate(deps, "admin", "missing", { name: "Y1", description: "", systemIds: [] }),
    ).rejects.toThrow();
  });

  it("rejects renaming a template to another template's name", async () => {
    const { store, deps } = createDeps();
    const { developer } = await seedCatalog(store);
    await createTemplate(deps, "admin", { name: "Intern", description: "", systemIds: [] });
    await expect(
      updateTemplate(deps, "admin", developer.id, { name: "Intern", description: "", systemIds: [] }),
    ).rejects.toThrow("already exists");
  });
});
