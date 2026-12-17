import { Octokit } from "@octokit/rest";
import type { GitHubApi } from "./github-connector";

/** GitHubApi implemented with Octokit. The token is only passed to Octokit and never logged. */
export function createOctokitApi(token: string, owner: string, repo: string): GitHubApi {
  const octokit = new Octokit({ auth: token, userAgent: "onboard-access-lifecycle", log: undefined });
  return {
    async addCollaborator(username) {
      const response = await octokit.rest.repos.addCollaborator({
        owner,
        repo,
        username,
        permission: "pull",
      });
      // 201 carries the invitation (with the permission GitHub granted); 204 has no body.
      const permission = response.status === 201 ? (response.data?.permissions ?? null) : null;
      return { status: response.status, permission };
    },
    async listInvitations() {
      const response = await octokit.rest.repos.listInvitations({ owner, repo, per_page: 100 });
      return response.data.map((invitation) => ({
        id: invitation.id,
        login: invitation.invitee?.login ?? null,
      }));
    },
    async deleteInvitation(invitationId) {
      await octokit.rest.repos.deleteInvitation({ owner, repo, invitation_id: invitationId });
    },
    async removeCollaborator(username) {
      await octokit.rest.repos.removeCollaborator({ owner, repo, username });
    },
  };
}
