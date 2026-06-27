import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["twilio"],
  typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
