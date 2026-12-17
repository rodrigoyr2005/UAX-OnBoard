import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output is only used for the Docker image (smaller runtime).
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  poweredByHeader: false,
  // The app build only type-checks application code; `npm run typecheck` checks everything.
  typescript: { tsconfigPath: "tsconfig.build.json" },
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
