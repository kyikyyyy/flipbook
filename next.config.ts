import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Cek dari HP di jaringan Wi-Fi yang sama (http://<IP-laptop>:3000).
  allowedDevOrigins: ["192.168.1.22"],
  // Sembunyikan badge "N" milik Next.js saat development agar layar bersih.
  devIndicators: false,
};

export default nextConfig;
