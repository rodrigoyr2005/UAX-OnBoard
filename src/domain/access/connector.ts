/**
 * Port for systems whose access can be automated (FR-07).
 * Implemented in src/infra/github by GitHubConnector (real) and MockGitHubConnector.
 */
export type ConnectorResult = { ok: true; message: string } | { ok: false; error: string };

export interface AccessConnector {
  readonly mode: "real" | "mock";
  grant(username: string): Promise<ConnectorResult>;
  revoke(username: string): Promise<ConnectorResult>;
}
