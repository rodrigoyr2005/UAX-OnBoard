import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output is only used for the Docker image (smaller runtime).
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
