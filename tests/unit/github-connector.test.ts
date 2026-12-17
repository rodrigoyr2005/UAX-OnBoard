import { describe, expect, it } from "vitest";
import { GitHubConnector, type GitHubApi } from "@/infra/github/github-connector";
import { isNotFound, mapGitHubError } from "@/infra/github/errors";
import { createAccessConnector, readGitHubConfig } from "@/infra/github";
import { MockGitHubConnector } from "@/infra/github/mock-connector";

function httpError(status: number, message = "", headers: Record<string, string> = {}) {
  return Object.assign(new Error(message), { status, response: { headers } });
}

class FakeApi implements GitHubApi {
  calls: string[] = [];
  addStatus = 201;
  addPermission: string | null = "read";
  invitations: { id: number; login: string | null }[] = [];
  addError?: Error;
  removeError?: Error;
  listError?: Error;

  async addCollaborator(username: string) {
    this.calls.push(`PUT collaborators/${username}`);
    if (this.addError) throw this.addError;
    return { status: this.addStatus, permission: this.addStatus === 201 ? this.addPermission : null };
  }
  async listInvitations() {
    this.calls.push("GET invitations");
    if (this.listError) throw this.listError;
    return this.invitations;
  }
  async deleteInvitation(id: number) {
    this.calls.push(`DELETE invitations/${id}`);
  }
  async removeCollaborator(username: string) {
    this.calls.push(`DELETE collaborators/${username}`);
    if (this.removeError) throw this.removeError;
  }
}

describe("FR-07 GitHub connector (real mode, API faked)", () => {
  it("GRANT adds the user as collaborator and reports the invitation", async () => {
    const api = new FakeApi();
    const result = await new GitHubConnector(api, "acme/OnBoard").grant("ana-garcia");
    expect(api.calls).toEqual(["PUT collaborators/ana-garcia"]);
    expect(result).toEqual({
      ok: true,
      message: "Invitation sent to @ana-garcia (read access to acme/OnBoard).",
    });
  });

  it("GRANT is idempotent when the user already has access (204)", async () => {
    const api = new FakeApi();
    api.addStatus = 204;
    const result = await new GitHubConnector(api, "acme/OnBoard").grant("ana-garcia");
    expect(result).toEqual({ ok: true, message: "@ana-garcia already has access to acme/OnBoard." });
  });

  it("GRANT reports the access level GitHub actually granted (write on personal repositories)", async () => {
    const api = new FakeApi();
    api.addPermission = "write";
    const result = await new GitHubConnector(api, "ana/personal-repo").grant("ana-garcia");
    expect(result.ok && result.message).toBe(
      "Invitation sent to @ana-garcia (write access to ana/personal-repo).",
    );
    api.addPermission = null;
    const unknown = await new GitHubConnector(api, "ana/personal-repo").grant("ana-garcia");
    expect(unknown.ok && unknown.message).toContain("(collaborator access to ana/personal-repo)");
  });

  it("REVOKE cancels the pending invitation first, then removes the collaborator", async () => {
    const api = new FakeApi();
    api.invitations = [
      { id: 7, login: "Ana-Garcia" },
      { id: 8, login: "someone-else" },
      { id: 9, login: null },
    ];
    const result = await new GitHubConnector(api, "acme/OnBoard").revoke("ana-garcia");
    expect(api.calls).toEqual(["GET invitations", "DELETE invitations/7", "DELETE collaborators/ana-garcia"]);
    expect(result.ok && result.message).toContain("Pending invitation cancelled");
  });

  it("REVOKE treats 'not found' as success (idempotent)", async () => {
    const api = new FakeApi();
    api.removeError = httpError(404, "Not Found");
    const result = await new GitHubConnector(api, "acme/OnBoard").revoke("ana-garcia");
    expect(result).toEqual({ ok: true, message: "Access to acme/OnBoard removed for @ana-garcia." });
  });

  it("returns readable errors instead of throwing", async () => {
    const api = new FakeApi();
    api.addError = httpError(401, "Bad credentials");
    expect(await new GitHubConnector(api, "acme/OnBoard").grant("ana")).toEqual({
      ok: false,
      error: "GitHub rejected the token (invalid or expired). Check GITHUB_TOKEN.",
    });
    api.listError = httpError(500);
    expect((await new GitHubConnector(api, "acme/OnBoard").revoke("ana")).ok).toBe(false);
    api.listError = undefined;
    api.removeError = httpError(403, "Resource not accessible");
    const revoke = await new GitHubConnector(api, "acme/OnBoard").revoke("ana");
    expect(revoke.ok).toBe(false);
  });

  it("rejects invalid usernames without calling the API", async () => {
    const api = new FakeApi();
    const connector = new GitHubConnector(api, "acme/OnBoard");
    expect((await connector.grant("bad name")).ok).toBe(false);
    expect((await connector.revoke("-bad")).ok).toBe(false);
    expect(api.calls).toEqual([]);
  });
});

describe("FR-07 GitHub error mapping", () => {
  it("maps HTTP errors to readable messages", () => {
    expect(mapGitHubError(httpError(401), "ana")).toMatch(/token/);
    expect(mapGitHubError(httpError(403, "API rate limit exceeded"), "ana")).toMatch(/rate limit/);
    expect(mapGitHubError(httpError(403, "", { "x-ratelimit-remaining": "0" }), "ana")).toMatch(/rate limit/);
    expect(mapGitHubError(httpError(429, "secondary rate limit"), "ana")).toMatch(/rate limit/);
    expect(mapGitHubError(httpError(403, "Forbidden"), "ana")).toMatch(/Administration: Read and write/);
    expect(mapGitHubError(httpError(404), "ana")).toBe(
      "GitHub user 'ana' or the demo repository was not found.",
    );
    expect(mapGitHubError(httpError(422), "ana")).toMatch(/rejected the username 'ana'/);
    expect(mapGitHubError(httpError(502), "ana")).toMatch(/unavailable/);
    expect(mapGitHubError(httpError(418), "ana")).toBe("GitHub request failed (HTTP 418).");
    expect(mapGitHubError(new TypeError("fetch failed"), "ana")).toMatch(/network error/);
  });

  it("never includes the token in the message", () => {
    const error = httpError(401, "Bad credentials for token github_pat_SECRET123");
    expect(mapGitHubError(error, "ana")).not.toContain("github_pat_SECRET123");
  });

  it("detects 404s", () => {
    expect(isNotFound(httpError(404))).toBe(true);
    expect(isNotFound(httpError(500))).toBe(false);
    expect(isNotFound("nope")).toBe(false);
  });
});

describe("NFR-03 mock mode and connector selection", () => {
  it("mock connector succeeds except for usernames containing 'fail'", async () => {
    const mock = new MockGitHubConnector();
    expect((await mock.grant("ana")).ok).toBe(true);
    expect((await mock.revoke("ana")).ok).toBe(true);
    expect((await mock.grant("please-FAIL")).ok).toBe(false);
    expect((await mock.revoke("fail-user")).ok).toBe(false);
  });

  it("uses mock mode by default and whenever the token is missing", () => {
    expect(createAccessConnector(readGitHubConfig({})).mode).toBe("mock");
    expect(createAccessConnector({ mode: "real", token: "", owner: "o", repo: "r" }).mode).toBe("mock");
    expect(createAccessConnector({ mode: "real", token: "t", owner: "o", repo: "r" }).mode).toBe("real");
    expect(
      readGitHubConfig({ GITHUB_MODE: "real", GITHUB_TOKEN: "t", GITHUB_OWNER: "o", GITHUB_DEMO_REPO: "r" }),
    ).toEqual({
      mode: "real",
      token: "t",
      owner: "o",
      repo: "r",
    });
  });
});
