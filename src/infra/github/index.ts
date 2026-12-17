import type { AccessConnector } from "@/domain/access/connector";
import { GitHubConnector } from "./github-connector";
import { MockGitHubConnector } from "./mock-connector";
import { createOctokitApi } from "./octokit-api";

export interface GitHubConfig {
  mode: "real" | "mock";
  token: string;
  owner: string;
  repo: string;
}

export function readGitHubConfig(env: Record<string, string | undefined> = process.env): GitHubConfig {
  return {
    mode: env.GITHUB_MODE === "real" ? "real" : "mock",
    token: env.GITHUB_TOKEN ?? "",
    owner: env.GITHUB_OWNER ?? "",
    repo: env.GITHUB_DEMO_REPO ?? "",
  };
}

/** Chooses the connector from environment variables. Without a complete configuration it uses mock mode. */
export function createAccessConnector(config: GitHubConfig = readGitHubConfig()): AccessConnector {
  if (config.mode === "real" && config.token && config.owner && config.repo) {
    return new GitHubConnector(
      createOctokitApi(config.token, config.owner, config.repo),
      `${config.owner}/${config.repo}`,
    );
  }
  return new MockGitHubConnector();
}
