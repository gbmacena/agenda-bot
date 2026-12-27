import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sem isto o next dev cria um AGENTS.md no projeto
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
