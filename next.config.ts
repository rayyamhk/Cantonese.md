import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  reactCompiler: true,
  reactStrictMode: true,
  // Next.js would add a block to AGENTS.md when an AI agent runs `pnpm dev`
  agentRules: false,
  experimental: {
    scrollRestoration: true,
  },
};

export default nextConfig;
