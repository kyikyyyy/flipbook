import type { NextConfig } from "next";

// Build khusus GitHub Pages: situs statis di https://<user>.github.io/flipbook/
const isGitHubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGitHubPages ? "/flipbook" : "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Cek dari HP di jaringan Wi-Fi yang sama (http://<IP-laptop>:3000).
  allowedDevOrigins: ["192.168.1.22"],
  // Sembunyikan badge "N" milik Next.js saat development agar layar bersih.
  devIndicators: false,
  // Vercel/lokal tetap server biasa; GitHub Actions build sebagai export statis.
  ...(isGitHubPages ? { output: "export" as const, trailingSlash: true, basePath } : {}),
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
