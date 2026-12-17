import { describe, expect, it } from "vitest";
import { onboardEmployee } from "@/domain/employees/lifecycle-service";
import { completeTask, failTask, retryTask, runAutomatedTask } from "@/domain/tasks/task-service";
import { createDeps, seedCatalog } from "../helpers/memory-store";

async function onboarded(username: string | null = "ana-garcia") {
  const ctx = createDeps();
  const { developer } = await seedCatalog(ctx.store);
  ctx.connector.result = { ok: false, error: "GitHub is unavailable" };
  const { employee, tasks } = await onboardEmployee(ctx.deps, "hr", {
    fullName: "Ana",
    email: "ana@acme.example",
    department: "Eng",
    roleTemplateId: developer.id,
    githubUsername: username,
    startDate: new Date("2027-01-10T00:00:00Z"),
  });
  return {
    ...ctx,
    employee,
    manual: tasks.filter((t) => !t.automated),
    github: tasks.find((t) => t.automated)!,
  };
}

describe("FR-05 IT completes or fails tasks", () => {
  it("marks a task DONE with the actor, time and note", async () => {
    const { deps, store, manual } = await onboarded();
    const done = await completeTask(deps, "it", manual[0]!.id, "  Mailbox created ");
    expect(done).toMatchObject({ status: "DONE", completedById: "it", notes: "Mailbox created" });
    expect(store.auditData.at(-1)).toMatchObject({ action: "TASK_COMPLETED", actorId: "it" });
    await expect(completeTask(deps, "it", manual[0]!.id)).rejects.toThrow("already done");
    await expect(completeTask(deps, "it", "missing")).rejects.toThrow("Task not found");
  });

  it("marks a task FAILED only with a note, and a failed task can still be completed", async () => {
    const { deps, manual } = await onboarded();
    await expect(failTask(deps, "it", manual[0]!.id, "   ")).rejects.toThrow("note is required");
    const failed = await failTask(deps, "it", manual[0]!.id, "Licence missing");
    expect(failed).toMatchObject({ status: "FAILED", notes: "Licence missing" });
    expect((await completeTask(deps, "it", manual[0]!.id)).status).toBe("DONE");
    await expect(failTask(deps, "it", manual[0]!.id, "late")).rejects.toThrow("cannot be marked as failed");
    await expect(failTask(deps, "it", "missing", "x")).rejects.toThrow("Task not found");
  });
});

describe("FR-07 / NFR-03 automated tasks never block the workflow", () => {
  it("a connector error sets FAILED with the error and audits it", async () => {
    const { store, github } = await onboarded();
    expect(github).toMatchObject({ status: "FAILED", lastError: "GitHub is unavailable" });
    expect(store.actions()).toContain("TASK_AUTOMATION_FAILED");
  });

  it("a thrown exception is also captured as FAILED", async () => {
    const { deps, connector, github } = await onboarded();
    connector.result = new Error("socket hang up");
    const task = await runAutomatedTask(deps, github.id);
    expect(task).toMatchObject({ status: "FAILED", lastError: "Unexpected error while contacting GitHub" });
  });

  it("retry succeeds once GitHub is back, and clears the error", async () => {
    const { deps, store, connector, github } = await onboarded();
    connector.result = { ok: true, message: "Invitation sent" };
    const task = await retryTask(deps, "it", github.id);
    expect(task).toMatchObject({ status: "DONE", lastError: null, notes: "Invitation sent" });
    expect(store.actions()).toEqual(
      expect.arrayContaining(["TASK_RETRY_REQUESTED", "TASK_AUTOMATION_SUCCEEDED"]),
    );
  });

  it("fails clearly when the employee has no GitHub username", async () => {
    const { github } = await onboarded(null);
    expect(github.lastError).toBe("The employee has no GitHub username");
  });

  it("only open automated tasks can be retried", async () => {
    const { deps, manual } = await onboarded();
    await expect(retryTask(deps, "it", manual[0]!.id)).rejects.toThrow("Only open automated tasks");
    await expect(retryTask(deps, "it", "missing")).rejects.toThrow("Task not found");
    await expect(runAutomatedTask(deps, "missing")).rejects.toThrow("Task not found");
  });

  it("does nothing when running a manual or completed task", async () => {
    const { deps, connector, manual } = await onboarded();
    const calls = connector.calls.length;
    expect((await runAutomatedTask(deps, manual[0]!.id)).status).toBe("PENDING");
    expect(connector.calls).toHaveLength(calls);
  });
});
