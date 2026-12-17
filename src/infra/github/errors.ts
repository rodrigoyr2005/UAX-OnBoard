/** Minimal shape of an Octokit RequestError (kept structural so it is easy to test). */
export interface HttpErrorLike {
  status?: number;
  message?: string;
  response?: { headers?: Record<string, string | number | undefined> };
}

function isHttpError(error: unknown): error is HttpErrorLike {
  return typeof error === "object" && error !== null && "status" in error;
}

/**
 * FR-07: maps GitHub API errors to readable messages. The token is never included.
 */
export function mapGitHubError(error: unknown, username: string): string {
  if (!isHttpError(error)) return "Could not reach GitHub (network error). Please retry later.";
  const status = error.status ?? 0;
  const message = (error.message ?? "").toLowerCase();
  const remaining = error.response?.headers?.["x-ratelimit-remaining"];

  if (status === 401) return "GitHub rejected the token (invalid or expired). Check GITHUB_TOKEN.";
  if ((status === 403 || status === 429) && (String(remaining) === "0" || message.includes("rate limit"))) {
    return "GitHub API rate limit exceeded. Please retry later.";
  }
  if (status === 403)
    return "The GitHub token lacks permission (needs Administration: Read and write on the repository).";
  if (status === 404) return `GitHub user '${username}' or the demo repository was not found.`;
  if (status === 422)
    return `GitHub rejected the username '${username}' (invalid user or cannot be added as collaborator).`;
  if (status >= 500) return "GitHub is unavailable at the moment. Please retry later.";
  return `GitHub request failed (HTTP ${status}).`;
}

export function isNotFound(error: unknown): boolean {
  return isHttpError(error) && error.status === 404;
}
