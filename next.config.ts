import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.CPANEL_STANDALONE === "1" ? "standalone" : undefined,
  experimental: { cpus: 2, agentUpgrade: "security" },
};

export default nextConfig;
