import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages à rendu dynamique classique : la plupart des écrans dépendent de la session.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
