import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Só o que o servidor usa. O Dockerfile pede; o "next start" não aceita
  output: process.env.SAIDA_PARA_DOCKER ? "standalone" : undefined,
  // Sem isto o next dev cria um AGENTS.md no projeto
  agentRules: false,
  // O endereço é a chave: não pode ir para outro site nem para um buscador
  headers: async () => [
    {
      source: "/remarcar/:path*",
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex" },
      ],
    },
  ],
  experimental: { agentUpgrade: false },
};

export default nextConfig;
