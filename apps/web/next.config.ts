import { withContentCollections } from "@content-collections/next";
import createBundleAnalyzer from "@next/bundle-analyzer";
import type { NextConfig } from "next";

const withAnalyzer = createBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  outputFileTracingIncludes: {
    registry: ["./registry/**/*"],
  },
  // Agents get Markdown from the same URL: `.md` on the end, or an Accept header.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/docs\\.md", destination: "/md" },
        { source: "/docs/:path+\\.md", destination: "/md/:path+" },
        {
          source: "/docs/:path*",
          has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }],
          destination: "/md/:path*",
        },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/docs/:path*",
        headers: [
          { key: "Vary", value: "Accept" },
          { key: "Link", value: '</llms.txt>; rel="llms-txt"' },
        ],
      },
    ];
  },
};

export default withContentCollections(withAnalyzer(nextConfig as any) as any);
