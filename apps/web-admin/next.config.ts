import type { NextConfig } from "next";

const adminBasePath = process.env.NEXT_PUBLIC_ADMIN_BASE_PATH?.trim() || "";
const useBasePath = adminBasePath === "/admin";

const nextConfig: NextConfig = {
  ...(useBasePath
    ? {
        basePath: "/admin",
        assetPrefix: "/admin",
      }
    : {}),
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
