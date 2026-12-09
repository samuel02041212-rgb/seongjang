import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 성경 본문은 API에서 파일로 읽는다.
  outputFileTracingIncludes: { "/api/**": ["./public/bible/krv.json"] },
  // 개발 중에만: 앱을 웹(expo start --web)으로 띄워 확인할 수 있게 API를 다른 포트에 연다.
  async headers() {
    if (process.env.NODE_ENV === "production") return [];
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET,POST,PUT,PATCH,DELETE,OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Authorization,Content-Type" },
        ],
      },
    ];
  },
};

export default nextConfig;
