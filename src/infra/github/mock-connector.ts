import type { AccessConnector, ConnectorResult } from "@/domain/access/connector";

/**
 * Mock connector used without a token, in tests and in the backup demo (NFR-03).
 * It succeeds, except for usernames containing "fail", to demonstrate error handling and retry.
 */
export class MockGitHubConnector implements AccessConnector {
  readonly mode = "mock" as const;

  async grant(username: string): Promise<ConnectorResult> {
    if (username.toLowerCase().includes("fail")) {
      return { ok: false, error: `Mock GitHub error: could not add '${username}' (simulated failure).` };
    }
    return { ok: true, message: `[mock] Invitation sent to @${username} (collaborator access).` };
  }

  async revoke(username: string): Promise<ConnectorResult> {
    if (username.toLowerCase().includes("fail")) {
      return { ok: false, error: `Mock GitHub error: could not remove '${username}' (simulated failure).` };
    }
    return { ok: true, message: `[mock] Access removed for @${username}.` };
  }
}
