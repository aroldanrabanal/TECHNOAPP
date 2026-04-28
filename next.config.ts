import type { NextConfig } from "next";

const isAndroidBuild = process.env.BUILD_TARGET === "android";

const nextConfig: NextConfig = {
  output: isAndroidBuild ? "export" : undefined,
  images: {
    unoptimized: isAndroidBuild,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.ra.co",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
};

export default nextConfig;
