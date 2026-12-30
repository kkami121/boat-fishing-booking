import type { NextConfig } from "next";

// GitHub Pages는 /저장소이름 아래에서 서비스되므로 배포 때 BASE_PATH를 넣어 준다.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: process.env.BASE_PATH || "",
  turbopack: { root: __dirname },
};

export default nextConfig;
