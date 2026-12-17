import type { NextConfig } from "next";

/** Baseline security headers sent with every response (NFR-01). */
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Standalone output is only used for the Docker image (smaller runtime).
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
  // The app build only type-checks application code; `npm run typecheck` checks everything.
  typescript: { tsconfigPath: "tsconfig.build.json" },
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
