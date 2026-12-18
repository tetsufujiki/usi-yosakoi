import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.USI_STATIC === "1" ? { output: "export" as const } : {}),
  images: {
    ...(process.env.USI_STATIC === "1" ? {loader:"custom" as const,loaderFile:"./loader.js"} : {}),
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        pathname: "/vi/**",
      },
    ],
  },
};

export default nextConfig;
