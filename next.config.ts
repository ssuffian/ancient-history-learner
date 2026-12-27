import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/web", destination: "/tree", permanent: true },
      { source: "/connections", destination: "/tree", permanent: true },
      { source: "/browse", destination: "/after", permanent: true },
      { source: "/eras", destination: "/after", permanent: true },
    ];
  },
};

export default nextConfig;
