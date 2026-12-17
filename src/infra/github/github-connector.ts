import type { AccessConnector, ConnectorResult } from "@/domain/access/connector";
import { isValidGithubUsername } from "@/lib/validation";
import { isNotFound, mapGitHubError } from "./errors";

/** The four GitHub REST calls OnBoard needs. Implemented with Octokit in octokit-api.ts. */
export interface GitHubApi {
  /** PUT /repos/{owner}/{repo}/collaborators/{username} — 201 invitation created, 204 already a collaborator. */
  addCollaborator(username: string): Promise<{ status: number }>;
  /** GET /repos/{owner}/{repo}/invitations */
  listInvitations(): Promise<{ id: number; login: string | null }[]>;
  /** DELETE /repos/{owner}/{repo}/invitations/{invitation_id} */
  deleteInvitation(invitationId: number): Promise<void>;
  /** DELETE /repos/{owner}/{repo}/collaborators/{username} */
  removeCollaborator(username: string): Promise<void>;
}

/** FR-07: real connector. Grants read ("pull") access to the demo repository and revokes it. */
export class GitHubConnector implements AccessConnector {
  readonly mode = "real" as const;

  constructor(
    private readonly api: GitHubApi,
    private readonly repository: string,
  ) {}

  async grant(username: string): Promise<ConnectorResult> {
    if (!isValidGithubUsername(username))
      return { ok: false, error: `'${username}' is not a valid GitHub username.` };
    try {
      const { status } = await this.api.addCollaborator(username);
      return status === 201
        ? { ok: true, message: `Invitation sent to @${username} (read access to ${this.repository}).` }
        : { ok: true, message: `@${username} already has read access to ${this.repository}.` };
    } catch (error) {
      return { ok: false, error: mapGitHubError(error, username) };
    }
  }

  /** Idempotent: cancels a pending invitation, then removes the collaborator. "Not found" counts as success. */
  async revoke(username: string): Promise<ConnectorResult> {
    if (!isValidGithubUsername(username))
      return { ok: false, error: `'${username}' is not a valid GitHub username.` };
    try {
      const invitations = await this.api.listInvitations();
      const pending = invitations.filter((inv) => inv.login?.toLowerCase() === username.toLowerCase());
      for (const invitation of pending) await this.api.deleteInvitation(invitation.id);
      try {
        await this.api.removeCollaborator(username);
      } catch (error) {
        if (!isNotFound(error)) throw error;
      }
      const cancelled = pending.length > 0 ? " Pending invitation cancelled." : "";
      return { ok: true, message: `Access to ${this.repository} removed for @${username}.${cancelled}` };
    } catch (error) {
      return { ok: false, error: mapGitHubError(error, username) };
    }
  }
}
