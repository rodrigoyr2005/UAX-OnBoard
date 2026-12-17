import type { AccessConnector, ConnectorResult } from "@/domain/access/connector";
import { isValidGithubUsername } from "@/lib/validation";
import { isNotFound, mapGitHubError } from "./errors";

/** The four GitHub REST calls OnBoard needs. Implemented with Octokit in octokit-api.ts. */
export interface GitHubApi {
  /**
   * PUT /repos/{owner}/{repo}/collaborators/{username} — 201 invitation created, 204 already a collaborator.
   * `permission` is the level GitHub reports in the invitation ("read", "write"…), when it returns one.
   */
  addCollaborator(username: string): Promise<{ status: number; permission?: string | null }>;
  /** GET /repos/{owner}/{repo}/invitations */
  listInvitations(): Promise<{ id: number; login: string | null }[]>;
  /** DELETE /repos/{owner}/{repo}/invitations/{invitation_id} */
  deleteInvitation(invitationId: number): Promise<void>;
  /** DELETE /repos/{owner}/{repo}/collaborators/{username} */
  removeCollaborator(username: string): Promise<void>;
}

/**
 * FR-07: real connector. Requests read ("pull") access to the demo repository and revokes it.
 * GitHub only honours the requested level on organisation-owned repositories; collaborators of a
 * personal repository always receive write access, so the message reports the level GitHub granted.
 */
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
      const { status, permission } = await this.api.addCollaborator(username);
      const level = permission ? `${permission} access` : "collaborator access";
      return status === 201
        ? { ok: true, message: `Invitation sent to @${username} (${level} to ${this.repository}).` }
        : { ok: true, message: `@${username} already has access to ${this.repository}.` };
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
