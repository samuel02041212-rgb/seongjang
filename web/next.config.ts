import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 성경 본문은 API에서 파일로 읽는다.
  outputFileTracingIncludes: { "/api/**": ["./public/bible/krv.json"] },
};

export default nextConfig;
